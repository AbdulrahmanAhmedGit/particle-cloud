import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PILOT_COUNT,
  SYMBOL_COUNT,
  TEXT_BYTE_LIMIT,
  codeForText,
  crc8,
  createMessageReceiver,
  decodeWordWithFlips,
  describePacketSchedule,
  encodeTextWords,
  encodeWordDetail,
  getDipolePositions,
  parseNumericInput,
  simulateXorGroup,
  utf8ByteLength,
  generatePythonSnippet,
} from './pureProtocol';
import { decodeGifFrames } from './gifDecoder';

function loadAuthenticModules() {
  const codeSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/engine/authentic/cloud-code.js'),
    'utf8',
  );
  const msgSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/engine/authentic/cloud-message.js'),
    'utf8',
  );
  const factory = new Function(
    'document',
    `${codeSrc}\n${msgSrc}\nreturn { cloudCode, cloudMessage };`,
  );
  return factory({}) as {
    cloudCode: {
      formatCode: (n: number) => string;
      codeForText: (t: string) => number | null;
    };
    cloudMessage: {
      encode: (t: string, repair?: boolean) => number[] | null;
      receive: () => (word: number, now: number) => { receiving: boolean; code?: number; text?: string } | null;
    };
  };
}

test('dipole positions match authentic pilot/data counts and deterministic coordinates', () => {
  const points = getDipolePositions();
  assert.equal(points.length, PILOT_COUNT + SYMBOL_COUNT);
  assert.equal(points.filter((p) => p.role === 'pilot').length, 24);
  assert.equal(points.filter((p) => p.role === 'data').length, 42);
  const again = getDipolePositions();
  assert.deepEqual(points[0], again[0]);
  assert.deepEqual(points[65], again[65]);
  // Offset magnitude must be exactly 8.4 units
  for (const pt of points) {
    assert.ok(Math.abs(Math.hypot(pt.dx, pt.dy) - 8.4) < 1e-9);
  }
});

test('CRC-8 and BCH(63,45,7) correct up to 3 bit flips reliably', () => {
  const testCodes = [0x0000, 0xb107, 0xb230, 0xffff, 0x1234];
  for (const code of testCodes) {
    const encoded = encodeWordDetail(code);
    assert.equal(encoded.bits.length, 42);
    assert.equal(crc8(code), encoded.crc);

    // 0 errors
    const clean = decodeWordWithFlips(encoded.codeword42);
    assert.equal(clean.correctedCode, code);
    assert.equal(clean.syndrome, 0);

    // 1 bit flip
    const oneFlip = decodeWordWithFlips(encoded.codeword42 ^ (1n << 5n));
    assert.equal(oneFlip.correctedCode, code);

    // 2 bit flips
    const twoFlips = decodeWordWithFlips(encoded.codeword42 ^ (1n << 3n) ^ (1n << 27n));
    assert.equal(twoFlips.correctedCode, code);

    // 3 bit flips
    const threeFlips = decodeWordWithFlips(
      encoded.codeword42 ^ (1n << 1n) ^ (1n << 19n) ^ (1n << 39n),
    );
    assert.equal(threeFlips.correctedCode, code);
  }
});

test('100% parity with authentic cloud-code.js and cloud-message.js across Arabic, English, mixed, and boundary payloads', () => {
  const auth = loadAuthenticModules();
  const payloads = [
    'test',
    'مرحبا 🌊',
    'للمعلومات هيئة.',
    'سحابة 0xB230',
    '  leading and trailing  ',
    'x'.repeat(32),
    'ا'.repeat(16), // 16 Arabic letters = 32 UTF-8 bytes exact limit!
  ];

  for (const text of payloads) {
    assert.ok(utf8ByteLength(text) <= TEXT_BYTE_LIMIT, `Expected <= 32 bytes for ${text}`);
    assert.equal(codeForText(text), auth.cloudCode.codeForText(text));
    assert.deepEqual(encodeTextWords(text, false), auth.cloudMessage.encode(text, false));
    assert.deepEqual(encodeTextWords(text, true), auth.cloudMessage.encode(text, true));
  }

  // Over 32 UTF-8 bytes must reject (even if character count <= 22!)
  assert.equal(utf8ByteLength('سحابة الجسيمات 0xB230'), 34);
  assert.equal(utf8ByteLength('ا'.repeat(17)), 34);
  assert.equal(encodeTextWords('ا'.repeat(17), false), null);
  assert.equal(auth.cloudMessage.encode('ا'.repeat(17), false), null);
});

test('XOR repair recovers one missing packet per group including erased length byte, and rejects 2 missing', () => {
  const words = encodeTextWords('مرحبا 🌊', true)!;
  const receiver = createMessageReceiver();

  // Drop one data packet in group 0 (index 1 = length byte word!) and one in group 1
  const schedule = describePacketSchedule('مرحبا 🌊', true)!;
  assert.equal(schedule.packets.length, words.length);

  let decoded: string | undefined;
  words.forEach((word, idx) => {
    // Skip word at idx 1 (length byte in group 0) and idx 8 (data byte in group 1)
    if (idx === 1 || idx === 8) return;
    const res = receiver(word, idx * 240);
    if (res?.text) decoded = res.text;
  });
  assert.equal(decoded, 'مرحبا 🌊');

  // Verify group simulator rules
  const singleDrop = simulateXorGroup([0x12, 0x20, 0x33], [1], false);
  assert.equal(singleDrop.status, 'recoverable');
  assert.equal(singleDrop.recoveredValue, 0x20);

  const doubleDrop = simulateXorGroup([0x12, 0x20, 0x33], [0, 1], false);
  assert.equal(doubleDrop.status, 'unrecoverable_multiple');

  const noParity = simulateXorGroup([0x12, 0x20, 0x33], [1], true);
  assert.equal(noParity.status, 'unrecoverable_no_parity');
});

test('numeric input parsing covers hex, binary, decimal, octal, and 16-bit bounds', () => {
  assert.deepEqual(parseNumericInput('0xB107', 'hex'), { ok: true, value: 45319 });
  assert.deepEqual(parseNumericInput('1011000100000111', 'binary'), { ok: true, value: 45319 });
  assert.deepEqual(parseNumericInput('45319', 'decimal'), { ok: true, value: 45319 });
  assert.deepEqual(parseNumericInput('130407', 'octal'), { ok: true, value: 45319 });
  assert.equal(parseNumericInput('65536', 'decimal').ok, false);
  assert.equal(parseNumericInput('', 'hex').ok, false);
});

test('GIF89a decoder parses real reference paper/particle-cloud-0xB230.gif into 36 frames of 450x450', () => {
  const gifPath = path.resolve(process.cwd(), 'public/paper/particle-cloud-0xB230.gif');
  const bytes = new Uint8Array(fs.readFileSync(gifPath));
  const decoded = decodeGifFrames(bytes);
  assert.equal(decoded.width, 450);
  assert.equal(decoded.height, 450);
  assert.equal(decoded.frames.length, 36);
  assert.equal(decoded.frames[0].delayMs, 80);
  assert.equal(decoded.frames[0].rgba.length, 450 * 450 * 4);
});

test('Python snippet generator formats Arabic text and custom parameters accurately', () => {
  const snippet = generatePythonSnippet({
    inputMode: 'text',
    text: 'مرحبا 🌊',
    numericValue: '0xB230',
    style: 'auto',
    size: 600,
    zoom: 1,
    seed: 42,
    particles: 30000,
    shellFraction: 0.68,
    rotation: 0.08,
    fold: 1.2,
    dust: 5250,
    filaments: 1,
    motion: 0.8,
    tint: '#1980da',
    background: '#ffffff',
    contrast: 1,
    frames: 36,
    frameMs: 80,
    packetMs: 240,
    blendMs: 72,
    palette: 256,
    repair: true,
    embedText: false,
  });
  assert.ok(snippet.includes('"مرحبا 🌊", mode=Mode.TEXT'));
  assert.ok(snippet.includes('size=600'));
  assert.ok(snippet.includes('repair=True'));
  assert.ok(snippet.includes('embed_text=False'));
});
