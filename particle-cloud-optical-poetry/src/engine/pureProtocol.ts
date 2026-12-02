export const PILOT_COUNT = 24;
export const SYMBOL_COUNT = 42;
export const CLOUD_RADIUS = 153;
export const TEXT_BYTE_LIMIT = 32;
export const PACKET_DURATION_MS = 240;
export const FRAME_DURATION_MS = 80;
export const BLEND_DURATION_MS = 72;
export const GROUP_SIZE = 5;
export const SYNC_MARKER = 0xfff1;
export const REPAIR_MARKER = 0xfff2;
export const FIRST_DATA_WORD = 0x4000;
export const FIRST_REPAIR_WORD = 0x6300;
export const BCH_GENERATOR = 0x782cfn;
export const BCH_PARITY_BITS = 18n;

export interface DipolePoint {
  index: number;
  role: 'pilot' | 'data';
  bitIndex: number | null;
  x: number;
  y: number;
  dx: number;
  dy: number;
  pilotSign: -1 | 1;
}

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

export function getDipolePositions(): DipolePoint[] {
  let seed = 0x43d891a5;
  function random(): number {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 0x100000000;
  }

  const raw: Array<{ x: number; y: number; dx: number; dy: number; sign: -1 | 1 }> = [];
  for (let row = -5; row <= 5; row++) {
    for (let column = -5; column <= 5; column++) {
      const x = column * 29;
      const y = row * 29;
      if (Math.hypot(x, y) > 135) continue;
      const angle = random() * 2 * Math.PI;
      raw.push({
        x: x + (random() - 0.5) * 10,
        y: y + (random() - 0.5) * 10,
        dx: 8.4 * Math.cos(angle),
        dy: 8.4 * Math.sin(angle),
        sign: random() < 0.5 ? -1 : 1,
      });
    }
  }

  for (let index = raw.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [raw[index], raw[other]] = [raw[other], raw[index]];
  }

  return raw.slice(0, PILOT_COUNT + SYMBOL_COUNT).map((point, index) => ({
    index,
    role: index < PILOT_COUNT ? 'pilot' : 'data',
    bitIndex: index < PILOT_COUNT ? null : index - PILOT_COUNT,
    x: point.x,
    y: point.y,
    dx: point.dx,
    dy: point.dy,
    pilotSign: point.sign,
  }));
}

export function formatCode(code: number): string {
  return `0x${(code & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
}

export function crc8(code: number): number {
  let crc = 0x9b;
  for (let bit = 15; bit >= 0; bit--) {
    const feedback = ((crc >>> 7) ^ (code >>> bit)) & 1;
    crc = ((crc << 1) & 255) ^ (feedback ? 0x07 : 0);
  }
  return crc;
}

export function bchSyndrome(word: bigint): number {
  let w = word;
  for (let shift = BigInt(SYMBOL_COUNT - 1) - BCH_PARITY_BITS; shift >= 0n; shift--) {
    if (w & (1n << (shift + BCH_PARITY_BITS))) {
      w ^= BCH_GENERATOR << shift;
    }
  }
  return Number(w);
}

let cachedCorrections: Uint32Array | null = null;
let cachedBitSyndromes: number[] | null = null;

function ensureBchTables(): { corrections: Uint32Array; bitSyndromes: number[] } {
  if (!cachedBitSyndromes) {
    cachedBitSyndromes = Array.from({ length: SYMBOL_COUNT }, (_, bit) => bchSyndrome(1n << BigInt(bit)));
  }
  if (!cachedCorrections) {
    const syndromes = cachedBitSyndromes;
    const table = new Uint32Array(1 << Number(BCH_PARITY_BITS));
    for (let a = 0; a < syndromes.length; a++) {
      table[syndromes[a]] = a + 1;
      for (let b = 0; b < a; b++) {
        table[syndromes[a] ^ syndromes[b]] = (a + 1) | ((b + 1) << 6);
        for (let c = 0; c < b; c++) {
          table[syndromes[a] ^ syndromes[b] ^ syndromes[c]] =
            (a + 1) | ((b + 1) << 6) | ((c + 1) << 12);
        }
      }
    }
    cachedCorrections = table;
  }
  return { corrections: cachedCorrections, bitSyndromes: cachedBitSyndromes };
}

export interface EncodedWordDetail {
  code: number;
  hex: string;
  crc: number;
  message24: number;
  parity18: number;
  codeword42: bigint;
  bits: number[]; // MSB first, length 42
}

export function encodeWordDetail(code: number): EncodedWordDetail {
  const cleanCode = code & 0xffff;
  const crc = crc8(cleanCode);
  const message24 = (cleanCode << 8) | crc;
  const shifted = BigInt(message24) << BCH_PARITY_BITS;
  const parity18 = bchSyndrome(shifted);
  const codeword42 = shifted | BigInt(parity18);
  const bits: number[] = [];
  for (let i = SYMBOL_COUNT - 1; i >= 0; i--) {
    bits.push(Number((codeword42 >> BigInt(i)) & 1n));
  }
  return {
    code: cleanCode,
    hex: formatCode(cleanCode),
    crc,
    message24,
    parity18,
    codeword42,
    bits,
  };
}

export interface BchDecodeAttempt {
  syndrome: number;
  correctedCode: number | null;
  correctedBits: number[];
  crcValid: boolean;
  flippedPositions: number[]; // 0-indexed from MSB (0..41)
}

export function decodeWordWithFlips(codeword42: bigint): BchDecodeAttempt {
  const { corrections } = ensureBchTables();
  const syn = bchSyndrome(codeword42);
  let flips = corrections[syn];
  if (syn !== 0 && !flips) {
    return {
      syndrome: syn,
      correctedCode: null,
      correctedBits: [],
      crcValid: false,
      flippedPositions: [],
    };
  }
  let word = codeword42;
  const flippedPositions: number[] = [];
  while (flips) {
    const bitPos = (flips & 63) - 1;
    word ^= 1n << BigInt(bitPos);
    flippedPositions.push(SYMBOL_COUNT - 1 - bitPos);
    flips >>>= 6;
  }
  const data = Number(word >> BCH_PARITY_BITS);
  const code = data >>> 8;
  const crcValid = (data & 255) === crc8(code);
  const correctedBits: number[] = [];
  for (let i = SYMBOL_COUNT - 1; i >= 0; i--) {
    correctedBits.push(Number((word >> BigInt(i)) & 1n));
  }
  return {
    syndrome: syn,
    correctedCode: crcValid ? code : null,
    correctedBits,
    crcValid,
    flippedPositions,
  };
}

export function codeForText(text: string): number | null {
  const bytes = utf8Encoder.encode(text);
  if (!bytes.length || bytes.length > 180) return null;
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }
  return ((hash >>> 16) ^ hash) & 0xffff;
}

export function utf8ByteLength(text: string): number {
  return utf8Encoder.encode(text).length;
}

export function encodeTextWords(text: string, repair = false): number[] | null {
  const bytes = utf8Encoder.encode(text);
  if (!bytes.length || bytes.length > TEXT_BYTE_LIMIT) return null;
  const check = codeForText(text);
  if (check === null) return null;
  const data = [bytes.length, ...bytes, check >> 8, check & 255];
  const words: number[] = [];
  for (let start = 0; start < data.length; start += GROUP_SIZE) {
    const group = data.slice(start, start + GROUP_SIZE);
    words.push(repair ? REPAIR_MARKER : SYNC_MARKER);
    group.forEach((byte, i) => {
      words.push(FIRST_DATA_WORD + (start + i) * 256 + byte);
    });
    if (repair) {
      const xor = group.reduce((acc, byte) => acc ^ byte, 0);
      words.push(FIRST_REPAIR_WORD + (start / GROUP_SIZE) * 256 + xor);
    }
  }
  return words;
}

export interface PacketItem {
  packetIndex: number;
  word: number;
  hex: string;
  kind: 'sync' | 'data' | 'parity';
  groupIndex: number;
  byteIndex: number | null;
  byteValue: number | null;
  label: string;
}

export interface PacketScheduleSummary {
  bytesLength: number;
  dataBytes: number[];
  check16: number;
  repair: boolean;
  packets: PacketItem[];
  loopDurationSec: number;
  framesPerPacket: number;
  totalFrames: number;
}

export function describePacketSchedule(
  text: string,
  repair = false,
  packetMs = PACKET_DURATION_MS,
  frameMs = FRAME_DURATION_MS,
): PacketScheduleSummary | null {
  const bytes = utf8Encoder.encode(text);
  if (!bytes.length || bytes.length > TEXT_BYTE_LIMIT) return null;
  const check = codeForText(text);
  if (check === null) return null;
  const dataBytes = [bytes.length, ...bytes, check >> 8, check & 255];
  const packets: PacketItem[] = [];
  let packetIndex = 0;

  for (let start = 0; start < dataBytes.length; start += GROUP_SIZE) {
    const groupIndex = start / GROUP_SIZE;
    const group = dataBytes.slice(start, start + GROUP_SIZE);
    const syncWord = repair ? REPAIR_MARKER : SYNC_MARKER;
    packets.push({
      packetIndex: packetIndex++,
      word: syncWord,
      hex: formatCode(syncWord),
      kind: 'sync',
      groupIndex,
      byteIndex: null,
      byteValue: null,
      label: repair ? 'SYNC-R' : 'SYNC',
    });

    group.forEach((byte, offset) => {
      const idx = start + offset;
      const word = FIRST_DATA_WORD + idx * 256 + byte;
      const label =
        idx === 0
          ? `LEN(${byte})`
          : idx <= bytes.length
            ? `B[${idx - 1}]`
            : idx === bytes.length + 1
              ? 'CHK_H'
              : 'CHK_L';
      packets.push({
        packetIndex: packetIndex++,
        word,
        hex: formatCode(word),
        kind: 'data',
        groupIndex,
        byteIndex: idx,
        byteValue: byte,
        label,
      });
    });

    if (repair) {
      const xor = group.reduce((acc, byte) => acc ^ byte, 0);
      const word = FIRST_REPAIR_WORD + groupIndex * 256 + xor;
      packets.push({
        packetIndex: packetIndex++,
        word,
        hex: formatCode(word),
        kind: 'parity',
        groupIndex,
        byteIndex: null,
        byteValue: xor,
        label: `XOR(${groupIndex})`,
      });
    }
  }

  const framesPerPacket = Math.max(1, Math.round(packetMs / frameMs));
  return {
    bytesLength: bytes.length,
    dataBytes,
    check16: check,
    repair,
    packets,
    loopDurationSec: (packets.length * packetMs) / 1000,
    framesPerPacket,
    totalFrames: packets.length * framesPerPacket,
  };
}

export type NumericInputMode = 'hex' | 'binary' | 'decimal' | 'octal';

export function parseNumericInput(
  raw: string,
  mode: NumericInputMode,
): { ok: true; value: number } | { ok: false; reason: 'empty' | 'format' | 'range' } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };

  let parsed = NaN;
  if (mode === 'hex') {
    const clean = trimmed.replace(/^0x/i, '');
    if (!/^[0-9a-fA-F]+$/.test(clean)) return { ok: false, reason: 'format' };
    parsed = Number.parseInt(clean, 16);
  } else if (mode === 'binary') {
    const clean = trimmed.replace(/^0b/i, '').replace(/\s+/g, '');
    if (!/^[01]+$/.test(clean)) return { ok: false, reason: 'format' };
    parsed = Number.parseInt(clean, 2);
  } else if (mode === 'decimal') {
    if (!/^\d+$/.test(trimmed)) return { ok: false, reason: 'format' };
    parsed = Number.parseInt(trimmed, 10);
  } else if (mode === 'octal') {
    const clean = trimmed.replace(/^0o/i, '');
    if (!/^[0-7]+$/.test(clean)) return { ok: false, reason: 'format' };
    parsed = Number.parseInt(clean, 8);
  }

  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 65535) {
    return { ok: false, reason: 'range' };
  }
  return { ok: true, value: parsed };
}

export function createMessageReceiver() {
  let lastMarker = -Infinity;
  let lastPacket = -Infinity;
  let activeMarker: number | undefined;
  const slots = new Map<number, number>();
  const parity = new Map<number, number>();

  function clear() {
    slots.clear();
    parity.clear();
  }

  return function accept(
    word: number,
    now: number,
  ): { receiving: boolean; code?: number; text?: string } | null {
    if (word === SYNC_MARKER || word === REPAIR_MARKER) {
      if (now - lastPacket > 3900 || (activeMarker !== undefined && activeMarker !== word)) {
        clear();
      }
      activeMarker = word;
      lastMarker = now;
      return { receiving: true };
    }
    const index = (word - FIRST_DATA_WORD) >> 8;
    const group = (word - FIRST_REPAIR_WORD) >> 8;
    const synchronized = now - lastMarker <= 3900;
    const isRepair = group >= 0 && group < Math.ceil((TEXT_BYTE_LIMIT + 3) / GROUP_SIZE);
    const dataWord = index >= 0 && index <= TEXT_BYTE_LIMIT + 2;
    if (!dataWord && !(isRepair && synchronized && activeMarker === REPAIR_MARKER)) return null;
    if (now - lastPacket > 3900) clear();
    lastPacket = now;
    const byte = word & 255;
    const map = dataWord ? slots : parity;
    const key = dataWord ? index : group;
    if (map.has(key) && map.get(key) !== byte) clear();
    map.set(key, byte);
    if (!synchronized) return null;

    const knownLength = slots.get(0);
    for (let length = knownLength ?? 1; length <= (knownLength ?? TEXT_BYTE_LIMIT); length++) {
      if (length < 1 || length > TEXT_BYTE_LIMIT) break;
      const data: Array<number | undefined> = Array.from({ length: length + 3 }, (_, i) =>
        slots.get(i),
      );
      if (knownLength === undefined && !parity.has(0)) break;
      for (const [block, xor] of parity) {
        const start = block * GROUP_SIZE;
        const end = Math.min(data.length, start + GROUP_SIZE);
        let recovered = xor;
        let missing = -1;
        for (let i = start; i < end; i++) {
          if (data[i] !== undefined) recovered ^= data[i]!;
          else if (missing < 0) missing = i;
          else {
            missing = -1;
            break;
          }
        }
        if (missing >= 0) data[missing] = recovered;
      }
      if (data[0] !== length || data.includes(undefined)) continue;
      try {
        const text = utf8Decoder.decode(Uint8Array.from(data.slice(1, -2) as number[]));
        const code = codeForText(text);
        if (code === data[length + 1]! * 256 + data[length + 2]!) {
          return { receiving: true, code, text };
        }
      } catch {
        // Retry if recovered bytes form invalid UTF-8.
      }
    }
    return { receiving: true };
  };
}

export interface XorGroupSimulationResult {
  groupBytes: number[];
  parityByte: number;
  droppedDataIndices: number[];
  parityDropped: boolean;
  status: 'complete' | 'recoverable' | 'unrecoverable_multiple' | 'unrecoverable_no_parity';
  recoveredIndex: number | null;
  recoveredValue: number | null;
}

export function simulateXorGroup(
  groupBytes: number[],
  droppedDataIndices: number[],
  parityDropped: boolean,
): XorGroupSimulationResult {
  const parityByte = groupBytes.reduce((acc, b) => acc ^ b, 0);
  const uniqueDropped = Array.from(new Set(droppedDataIndices)).filter(
    (idx) => idx >= 0 && idx < groupBytes.length,
  );

  if (uniqueDropped.length === 0) {
    return {
      groupBytes,
      parityByte,
      droppedDataIndices: uniqueDropped,
      parityDropped,
      status: 'complete',
      recoveredIndex: null,
      recoveredValue: null,
    };
  }

  if (parityDropped) {
    return {
      groupBytes,
      parityByte,
      droppedDataIndices: uniqueDropped,
      parityDropped,
      status: 'unrecoverable_no_parity',
      recoveredIndex: null,
      recoveredValue: null,
    };
  }

  if (uniqueDropped.length > 1) {
    return {
      groupBytes,
      parityByte,
      droppedDataIndices: uniqueDropped,
      parityDropped,
      status: 'unrecoverable_multiple',
      recoveredIndex: null,
      recoveredValue: null,
    };
  }

  const missingIndex = uniqueDropped[0];
  let recovered = parityByte;
  for (let i = 0; i < groupBytes.length; i++) {
    if (i !== missingIndex) recovered ^= groupBytes[i];
  }

  return {
    groupBytes,
    parityByte,
    droppedDataIndices: uniqueDropped,
    parityDropped,
    status: 'recoverable',
    recoveredIndex: missingIndex,
    recoveredValue: recovered,
  };
}

export interface DegradationParams {
  noise: number; // 0..60
  blurRadius: number; // 0..6
  contrast: number; // 0.15..1.0
}

export function applyChannelDegradation(
  sourceData: Uint8ClampedArray,
  width: number,
  height: number,
  params: DegradationParams,
  seedInput = 0x9e3779b9,
): Uint8ClampedArray {
  const length = width * height * 4;
  let working = new Uint8ClampedArray(sourceData);

  // Separable box blur approximation (two passes for smooth optical blur)
  const r = Math.max(0, Math.min(8, Math.round(params.blurRadius)));
  if (r > 0) {
    const temp = new Uint8ClampedArray(length);
    const span = 2 * r + 1;
    // Horizontal pass
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sr = 0, sg = 0, sb = 0;
        for (let k = -r; k <= r; k++) {
          const cx = Math.max(0, Math.min(width - 1, x + k));
          const idx = 4 * (y * width + cx);
          sr += working[idx];
          sg += working[idx + 1];
          sb += working[idx + 2];
        }
        const out = 4 * (y * width + x);
        temp[out] = sr / span;
        temp[out + 1] = sg / span;
        temp[out + 2] = sb / span;
        temp[out + 3] = working[out + 3];
      }
    }
    // Vertical pass
    const outArr = new Uint8ClampedArray(length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sr = 0, sg = 0, sb = 0;
        for (let k = -r; k <= r; k++) {
          const cy = Math.max(0, Math.min(height - 1, y + k));
          const idx = 4 * (cy * width + x);
          sr += temp[idx];
          sg += temp[idx + 1];
          sb += temp[idx + 2];
        }
        const out = 4 * (y * width + x);
        outArr[out] = sr / span;
        outArr[out + 1] = sg / span;
        outArr[out + 2] = sb / span;
        outArr[out + 3] = temp[out + 3];
      }
    }
    working = outArr;
  }

  // Contrast compression around paper white (or neutral midpoint) + deterministic noise
  let seed = seedInput >>> 0;
  const c = Math.max(0.1, Math.min(1, params.contrast));
  const noiseAmp = Math.max(0, params.noise);
  for (let i = 0; i < length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = ((seed >>> 24) / 255 - 0.5) * 2 * noiseAmp;
    for (let ch = 0; ch < 3; ch++) {
      const compressed = 255 - (255 - working[i + ch]) * c + n;
      working[i + ch] = Math.max(0, Math.min(255, Math.round(compressed)));
    }
  }

  return working;
}

export interface PlaygroundConfig {
  inputMode: 'text' | NumericInputMode;
  text: string;
  numericValue: string;
  style: 'auto' | 'classic' | 'shell';
  size: number;
  zoom: number;
  seed: number;
  particles: number;
  shellFraction: number;
  rotation: number;
  fold: number;
  dust: number;
  filaments: number;
  motion: number;
  tint: string;
  background: string;
  contrast: number;
  frames: number;
  frameMs: number;
  packetMs: number;
  blendMs: number;
  palette: number;
  repair: boolean;
  embedText: boolean;
}

export function generatePythonSnippet(config: PlaygroundConfig): string {
  const escapedText = config.text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const payloadArg =
    config.inputMode === 'text'
      ? `"${escapedText}", mode=Mode.TEXT`
      : config.inputMode === 'decimal'
        ? `${Number.parseInt(config.numericValue || '0', 10) || 0}, mode=Mode.DECIMAL`
        : `"${config.numericValue}", mode=Mode.${config.inputMode.toUpperCase()}`;

  const optLines: string[] = [];
  if (config.style !== 'auto') optLines.push(`    style="${config.style}",`);
  if (config.size !== 450) optLines.push(`    size=${config.size},`);
  if (config.zoom !== 1) optLines.push(`    zoom=${config.zoom},`);
  if (config.seed !== 0xf501d) optLines.push(`    seed=0x${config.seed.toString(16)},`);
  if (config.particles !== 24000) optLines.push(`    particles=${config.particles},`);
  if (config.shellFraction !== 0.68) optLines.push(`    shell_fraction=${config.shellFraction},`);
  if (config.rotation !== 0.105) optLines.push(`    rotation=${config.rotation},`);
  if (config.fold !== 1) optLines.push(`    fold=${config.fold},`);
  if (config.dust !== 5250) optLines.push(`    dust=${config.dust},`);
  if (config.filaments !== 1) optLines.push(`    filaments=${config.filaments},`);
  if (config.motion !== 1) optLines.push(`    motion=${config.motion},`);
  if (config.tint.toLowerCase() !== '#1980da') optLines.push(`    tint="${config.tint}",`);
  if (config.background.toLowerCase() !== '#ffffff') optLines.push(`    background="${config.background}",`);
  if (config.contrast !== 1) optLines.push(`    contrast=${config.contrast},`);
  if (config.frames !== 36) optLines.push(`    frames=${config.frames},`);
  if (config.frameMs !== 80) optLines.push(`    frame_ms=${config.frameMs},`);
  if (config.packetMs !== 240) optLines.push(`    packet_ms=${config.packetMs},`);
  if (config.blendMs !== 72) optLines.push(`    blend_ms=${config.blendMs},`);
  if (config.palette !== 256) optLines.push(`    palette=${config.palette},`);
  if (config.repair) optLines.push(`    repair=True,`);
  if (!config.embedText) optLines.push(`    embed_text=False,`);

  const optionsBlock =
    optLines.length > 0 ? `,\n    options=Options(\n${optLines.join('\n')}\n    )` : '';

  return `from particle_cloud import Mode, Options, save_gif\n\nsave_gif(\n    "particle-cloud.gif",\n    ${payloadArg}${optionsBlock}\n)`;
}
