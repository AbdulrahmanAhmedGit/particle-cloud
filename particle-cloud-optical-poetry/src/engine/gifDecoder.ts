export interface DecodedGifFrame {
  index: number;
  width: number;
  height: number;
  delayMs: number;
  rgba: Uint8ClampedArray;
}

export interface DecodedGifResult {
  width: number;
  height: number;
  frames: DecodedGifFrame[];
  comments: string[];
}

function lzwDecode(minCodeSize: number, data: Uint8Array, pixelCount: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = endCode + 1;
  let codeMask = (1 << codeSize) - 1;

  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4096);

  for (let i = 0; i < clearCode; i++) {
    prefix[i] = -1;
    suffix[i] = i;
  }

  const output = new Uint8Array(pixelCount);
  let outPos = 0;

  let bitBuf = 0;
  let bitCount = 0;
  let bytePos = 0;

  function readCode(): number {
    while (bitCount < codeSize && bytePos < data.length) {
      bitBuf |= data[bytePos++] << bitCount;
      bitCount += 8;
    }
    if (bitCount < codeSize) return endCode;
    const code = bitBuf & codeMask;
    bitBuf >>= codeSize;
    bitCount -= codeSize;
    return code;
  }

  let prevCode = -1;
  let firstChar = 0;

  while (outPos < pixelCount) {
    const code = readCode();
    if (code === clearCode) {
      codeSize = minCodeSize + 1;
      nextCode = endCode + 1;
      codeMask = (1 << codeSize) - 1;
      prevCode = -1;
      continue;
    }
    if (code === endCode) break;

    if (prevCode === -1) {
      output[outPos++] = suffix[code];
      prevCode = code;
      firstChar = code;
      continue;
    }

    let inCode = code;
    let stackTop = 0;
    if (code >= nextCode) {
      stack[stackTop++] = firstChar;
      inCode = prevCode;
    }

    while (inCode >= clearCode && stackTop < 4096) {
      stack[stackTop++] = suffix[inCode];
      inCode = prefix[inCode];
    }

    firstChar = suffix[inCode];
    stack[stackTop++] = firstChar;

    while (stackTop > 0 && outPos < pixelCount) {
      output[outPos++] = stack[--stackTop];
    }

    if (nextCode < 4096) {
      prefix[nextCode] = prevCode;
      suffix[nextCode] = firstChar;
      nextCode++;
      if (nextCode > codeMask && codeSize < 12) {
        codeSize++;
        codeMask = (1 << codeSize) - 1;
      }
    }
    prevCode = code;
  }

  return output;
}

export function decodeGifFrames(bytes: Uint8Array): DecodedGifResult {
  if (bytes.length < 13) throw new Error('Invalid GIF: file too short');
  const sig = String.fromCharCode(...bytes.slice(0, 6));
  if (sig !== 'GIF89a' && sig !== 'GIF87a') {
    throw new Error('Invalid GIF header');
  }

  let pos = 6;
  const width = bytes[pos] | (bytes[pos + 1] << 8);
  const height = bytes[pos + 2] | (bytes[pos + 3] << 8);
  const packed = bytes[pos + 4];
  const bgIndex = bytes[pos + 5];
  pos += 7;

  const hasGct = (packed & 0x80) !== 0;
  const gctSize = hasGct ? 1 << ((packed & 0x07) + 1) : 0;
  let gct: Uint8Array | null = null;
  if (hasGct) {
    gct = bytes.subarray(pos, pos + gctSize * 3);
    pos += gctSize * 3;
  }

  const canvas = new Uint8ClampedArray(width * height * 4);
  if (gct && bgIndex * 3 + 2 < gct.length) {
    for (let i = 0; i < canvas.length; i += 4) {
      canvas[i] = 255;
      canvas[i + 1] = 255;
      canvas[i + 2] = 255;
      canvas[i + 3] = 255;
    }
  }

  let disposal = 0;
  let transparent = false;
  let transparentIndex = 0;
  let delayMs = 80;

  const frames: DecodedGifFrame[] = [];
  const comments: string[] = [];
  const utf8 = new TextDecoder('utf-8', { fatal: false });

  function readSubBlocks(): Uint8Array {
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (pos < bytes.length) {
      const len = bytes[pos++];
      if (len === 0) break;
      const chunk = bytes.subarray(pos, pos + len);
      chunks.push(chunk);
      total += chunk.length;
      pos += len;
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    return merged;
  }

  while (pos < bytes.length) {
    const block = bytes[pos++];
    if (block === 0x3b) break; // Trailer

    if (block === 0x21) {
      const label = bytes[pos++];
      if (label === 0xf9) {
        // Graphic Control Extension
        const blockSize = bytes[pos++];
        const gcePacked = bytes[pos];
        disposal = (gcePacked >> 2) & 0x07;
        transparent = (gcePacked & 0x01) !== 0;
        const delayCs = bytes[pos + 1] | (bytes[pos + 2] << 8);
        delayMs = delayCs > 0 ? delayCs * 10 : 80;
        transparentIndex = bytes[pos + 3];
        pos += blockSize;
        if (bytes[pos] === 0) pos++;
      } else if (label === 0xfe) {
        const raw = readSubBlocks();
        comments.push(utf8.decode(raw));
      } else {
        readSubBlocks();
      }
      continue;
    }

    if (block === 0x2c) {
      const left = bytes[pos] | (bytes[pos + 1] << 8);
      const top = bytes[pos + 2] | (bytes[pos + 3] << 8);
      const frameW = bytes[pos + 4] | (bytes[pos + 5] << 8);
      const frameH = bytes[pos + 6] | (bytes[pos + 7] << 8);
      const imgPacked = bytes[pos + 8];
      pos += 9;

      const hasLct = (imgPacked & 0x80) !== 0;
      const interlaced = (imgPacked & 0x40) !== 0;
      const lctSize = hasLct ? 1 << ((imgPacked & 0x07) + 1) : 0;
      let palette = gct;
      if (hasLct) {
        palette = bytes.subarray(pos, pos + lctSize * 3);
        pos += lctSize * 3;
      }
      const minCodeSize = bytes[pos++];
      const lzwData = readSubBlocks();
      const indices = lzwDecode(minCodeSize, lzwData, frameW * frameH);
      const prevSnapshot = disposal === 3 ? new Uint8ClampedArray(canvas) : null;

      if (palette) {
        const rowMap = (y: number): number => {
          if (!interlaced) return y;
          const passes = [
            { start: 0, step: 8 },
            { start: 4, step: 8 },
            { start: 2, step: 4 },
            { start: 1, step: 2 },
          ];
          let remaining = y;
          for (const pass of passes) {
            const count = Math.ceil((frameH - pass.start) / pass.step);
            if (remaining < count) return pass.start + remaining * pass.step;
            remaining -= count;
          }
          return y;
        };

        for (let y = 0; y < frameH; y++) {
          const destY = top + rowMap(y);
          if (destY < 0 || destY >= height) continue;
          for (let x = 0; x < frameW; x++) {
            const destX = left + x;
            if (destX < 0 || destX >= width) continue;
            const colorIdx = indices[y * frameW + x];
            if (transparent && colorIdx === transparentIndex) continue;
            const p = colorIdx * 3;
            const dst = (destY * width + destX) * 4;
            canvas[dst] = palette[p] ?? 255;
            canvas[dst + 1] = palette[p + 1] ?? 255;
            canvas[dst + 2] = palette[p + 2] ?? 255;
            canvas[dst + 3] = 255;
          }
        }
      }

      frames.push({
        index: frames.length,
        width,
        height,
        delayMs,
        rgba: new Uint8ClampedArray(canvas),
      });

      if (disposal === 2) {
        for (let y = 0; y < frameH; y++) {
          const destY = top + y;
          if (destY < 0 || destY >= height) continue;
          for (let x = 0; x < frameW; x++) {
            const destX = left + x;
            if (destX < 0 || destX >= width) continue;
            const dst = (destY * width + destX) * 4;
            canvas[dst] = 255;
            canvas[dst + 1] = 255;
            canvas[dst + 2] = 255;
            canvas[dst + 3] = 255;
          }
        }
      } else if (disposal === 3 && prevSnapshot) {
        canvas.set(prevSnapshot);
      }

      disposal = 0;
      transparent = false;
      transparentIndex = 0;
      delayMs = 80;
    }
  }

  return { width, height, frames, comments };
}
