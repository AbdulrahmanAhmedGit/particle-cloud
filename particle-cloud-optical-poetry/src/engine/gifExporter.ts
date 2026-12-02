import { GIFEncoder, applyPalette, quantize } from './authentic/gifenc-1.0.3.mjs';
import { getAuthenticCloudApi } from './cloudBridge';
import {
  PlaygroundConfig,
  parseNumericInput,
  encodeTextWords,
  decodeWordWithFlips,
} from './pureProtocol';
import { decodeGifFrames } from './gifDecoder';

export interface ExportGifResult {
  bytes: Uint8Array;
  blob: Blob;
  frameCount: number;
  wordCount: number;
  durationMs: number;
  usedCommentMetadata: boolean;
}

export async function exportParticleCloudGif(
  config: PlaygroundConfig,
  onProgress?: (fraction: number) => void,
): Promise<ExportGifResult> {
  const api = getAuthenticCloudApi();

  let words: number[];
  const isText = config.inputMode === 'text';
  if (config.inputMode === 'text') {
    const encoded = encodeTextWords(config.text, config.repair);
    if (!encoded) {
      throw new Error('Text must contain 1 to 32 UTF-8 bytes.');
    }
    words = encoded;
  } else {
    const parsed = parseNumericInput(config.numericValue, config.inputMode);
    if (!parsed.ok) {
      throw new Error('Numeric payload must be an unsigned 16-bit integer (0–65535).');
    }
    words = [parsed.value];
  }

  const classic = config.style === 'classic' || (config.style === 'auto' && !isText);
  const engineOptions = {
    style: config.style,
    size: config.size,
    zoom: config.zoom,
    seed: config.seed,
    particles: config.particles,
    shell_fraction: config.shellFraction,
    rotation: config.rotation,
    fold: config.fold,
    dust: config.dust,
    filaments: config.filaments,
    motion: config.motion,
    tint: config.tint,
    background: config.background,
    contrast: config.contrast,
    frames: config.frames,
    frame_ms: config.frameMs,
    packet_ms: config.packetMs,
    blend_ms: config.blendMs,
    palette: config.palette,
    repeat: 0,
    embed_text: config.embedText,
    repair: config.repair,
  };

  const renderClassic = classic ? api.createClassicParticleEngine(engineOptions) : null;
  const renderShell = classic ? null : api.createParticleEngine(undefined, engineOptions);

  const textureCache = new Map<number, HTMLCanvasElement>();
  const textures = words.map((w) => {
    let tex = textureCache.get(w);
    if (!tex) {
      tex = api.cloudCode.createTexture(w, words.length > 1);
      textureCache.set(w, tex);
    }
    return tex;
  });

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = config.size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const frames =
    words.length === 1
      ? config.frames
      : Math.max(1, Math.round((words.length * config.packetMs) / config.frameMs));

  const gif = GIFEncoder();
  const recolor = api.cloudColorMap(config.tint, config.background, config.contrast);
  let palette: number[][] | undefined;

  for (let i = 0; i < frames; i++) {
    const t = (i + 0.5) * config.frameMs;
    const index = Math.floor(t / config.packetMs) % words.length;
    const phase = t % config.packetMs;
    const blend = words.length > 1 ? api.cloudMessage.blendAt(phase, config.blendMs) : 1;

    ctx.resetTransform();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, config.size, config.size);
    ctx.translate(config.size / 2, config.size / 2);
    ctx.scale((config.size * config.zoom) / 450, (config.size * config.zoom) / 450);
    ctx.translate(-225, -225);

    const time =
      words.length > 1 ? t / 1000 : 3 * (1 - Math.cos((2 * Math.PI * i) / frames));
    if (renderClassic) {
      renderClassic(ctx, time * config.motion, textures[index]);
    } else if (renderShell) {
      renderShell(
        ctx,
        time * config.motion,
        textures[index],
        textures[(index + words.length - 1) % words.length],
        blend,
      );
    }

    const { data } = ctx.getImageData(0, 0, config.size, config.size);
    if (recolor) recolor(data);
    if (!palette) palette = quantize(data, config.palette);
    gif.writeFrame(applyPalette(data, palette), config.size, config.size, {
      palette: i === 0 ? palette : undefined,
      delay: config.frameMs,
      repeat: 0,
    });

    if (onProgress && i % 4 === 0) {
      onProgress((i + 1) / frames);
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  gif.finish();
  const rawBytes = gif.bytes();
  let finalBytes: Uint8Array;
  const usedCommentMetadata = isText && config.embedText;
  if (usedCommentMetadata) {
    const commentBlock = api.cloudMessage.gifComment(config.text);
    finalBytes = new Uint8Array(rawBytes.length - 1 + commentBlock.length);
    finalBytes.set(rawBytes.subarray(0, -1), 0);
    finalBytes.set(commentBlock, rawBytes.length - 1);
  } else {
    finalBytes = rawBytes;
  }

  onProgress?.(1);
  return {
    bytes: finalBytes,
    blob: new Blob([finalBytes as unknown as BlobPart], { type: 'image/gif' }),
    frameCount: frames,
    wordCount: words.length,
    durationMs: frames * config.frameMs,
    usedCommentMetadata,
  };
}

export interface OpticalGifVerification {
  frameCount: number;
  width: number;
  height: number;
  decodedFrameWords: Array<{
    frameIndex: number;
    word: number | null;
    score: number;
    channel: string | null;
  }>;
  recoveredNumericCode: number | null;
  recoveredText: string | null;
  embeddedCommentText: string | null;
  method: 'optical_pixels_text' | 'optical_pixels_numeric' | 'failed';
}

export async function verifyGifByOpticalPixels(
  gifBytes: Uint8Array,
  onProgress?: (fraction: number) => void,
): Promise<OpticalGifVerification> {
  const api = getAuthenticCloudApi();
  const decoded = decodeGifFrames(gifBytes);
  const accept = api.cloudMessage.receive();

  const commentPrefix = 'PARTICLE-CLOUD-TEXT:';
  const commentHit = decoded.comments.find((c) => c.startsWith(commentPrefix));
  const embeddedCommentText = commentHit ? commentHit.slice(commentPrefix.length) : null;

  const canvas = document.createElement('canvas');
  canvas.width = decoded.width;
  canvas.height = decoded.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  let recoveredText: string | null = null;
  const wordCounts = new Map<number, number>();
  const decodedFrameWords: OpticalGifVerification['decodedFrameWords'] = [];
  let elapsedMs = 0;
  let previousEvidence: ReturnType<typeof api.cloudCode.scanCloud>['evidence'] = null;

  for (let i = 0; i < decoded.frames.length; i++) {
    const frame = decoded.frames[i];
    const imageData = new ImageData(
      new Uint8ClampedArray(frame.rgba),
      frame.width,
      frame.height,
    );
    const scan = api.cloudCode.scanCloud(imageData, previousEvidence);
    if (scan.evidence) previousEvidence = scan.evidence;

    decodedFrameWords.push({
      frameIndex: i,
      word: scan.code,
      score: scan.evidence?.score ?? 0,
      channel: scan.evidence?.channel ?? null,
    });

    if (scan.code !== null) {
      wordCounts.set(scan.code, (wordCounts.get(scan.code) ?? 0) + 1);
      const msgState = accept(scan.code, elapsedMs);
      if (msgState?.text) {
        recoveredText = msgState.text;
      }
    }

    elapsedMs += frame.delayMs;
    if (onProgress && i % 3 === 0) {
      onProgress((i + 1) / decoded.frames.length);
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  onProgress?.(1);

  if (recoveredText !== null) {
    return {
      frameCount: decoded.frames.length,
      width: decoded.width,
      height: decoded.height,
      decodedFrameWords,
      recoveredNumericCode: null,
      recoveredText,
      embeddedCommentText,
      method: 'optical_pixels_text',
    };
  }

  let bestCode: number | null = null;
  let bestCount = 0;
  for (const [code, count] of wordCounts.entries()) {
    if (count > bestCount) {
      bestCode = code;
      bestCount = count;
    }
  }

  if (bestCode !== null) {
    return {
      frameCount: decoded.frames.length,
      width: decoded.width,
      height: decoded.height,
      decodedFrameWords,
      recoveredNumericCode: bestCode,
      recoveredText: null,
      embeddedCommentText,
      method: 'optical_pixels_numeric',
    };
  }

  return {
    frameCount: decoded.frames.length,
    width: decoded.width,
    height: decoded.height,
    decodedFrameWords,
    recoveredNumericCode: null,
    recoveredText: null,
    embeddedCommentText,
    method: 'failed',
  };
}

export { decodeWordWithFlips };
