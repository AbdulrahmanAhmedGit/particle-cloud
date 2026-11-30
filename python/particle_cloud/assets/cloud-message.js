const cloudMessage = (() => {
  const limit = 32;
  const frameDuration = 240;
  const marker = 0xfff1;
  const repairMarker = 0xfff2;
  const firstRepair = 0x6300;
  const groupSize = 5;
  const isMarker = (word) => word === marker || word === repairMarker;
  const firstWord = 0x4000;
  const comment = 'PARTICLE-CLOUD-TEXT:';
  const utf8 = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

  function encode(text, repair = false) {
    const bytes = utf8.encode(text);
    if (!bytes.length || bytes.length > limit) return null;
    const check = cloudCode.codeForText(text);
    const data = [bytes.length, ...bytes, check >> 8, check & 255];
    const words = [];
    for (let start = 0; start < data.length; start += groupSize) {
      const group = data.slice(start, start + groupSize);
      words.push(repair ? repairMarker : marker);
      group.forEach((byte, i) => words.push(firstWord + (start + i) * 256 + byte));
      if (repair) words.push(firstRepair + start / groupSize * 256 + group.reduce((xor, byte) => xor ^ byte, 0));
    }
    return words;
  }

  function blendAt(phase, duration) {
    const t = duration ? Math.min(1, phase / duration) : 1;
    return t * t * (3 - 2 * t);
  }

  function receive() {
    let lastMarker = -Infinity;
    let lastPacket = -Infinity;
    let activeMarker;
    const slots = new Map();
    const parity = new Map();

    function clear() {
      slots.clear();
      parity.clear();
    }

    return function accept(word, now) {
      if (isMarker(word)) {
        if (now - lastPacket > 3900 || (activeMarker !== undefined && activeMarker !== word)) clear();
        activeMarker = word;
        lastMarker = now;
        return { receiving: true };
      }

      const index = (word - firstWord) >> 8;
      const group = (word - firstRepair) >> 8;
      const synchronized = now - lastMarker <= 3900;
      const isRepair = group >= 0 && group < Math.ceil((limit + 3) / groupSize);
      const dataWord = index >= 0 && index <= limit + 2;
      if (!dataWord && !(isRepair && synchronized && activeMarker === repairMarker)) return null;
      if (now - lastPacket > 3900) clear();
      lastPacket = now;
      const byte = word & 255;
      const map = dataWord ? slots : parity;
      const key = dataWord ? index : group;
      if (map.has(key) && map.get(key) !== byte) clear();
      map.set(key, byte);
      if (!synchronized) return null;

      // Recover into a temporary array. Only received bytes enter the cache.
      // With an erased length, try the lengths that are consistent with XOR.
      const knownLength = slots.get(0);
      for (let length = knownLength ?? 1; length <= (knownLength ?? limit); length++) {
        if (length < 1 || length > limit) break;
        const data = Array.from({ length: length + 3 }, (_, i) => slots.get(i));
        if (knownLength === undefined && !parity.has(0)) break;
        for (const [block, xor] of parity) {
          const start = block * groupSize;
          const end = Math.min(data.length, start + groupSize);
          let recovered = xor, missing = -1;
          for (let i = start; i < end; i++) {
            if (data[i] !== undefined) recovered ^= data[i];
            else if (missing < 0) missing = i;
            else { missing = -1; break; }
          }
          if (missing >= 0) data[missing] = recovered;
        }
        if (data[0] !== length || data.includes(undefined)) continue;
        try {
          const text = decoder.decode(Uint8Array.from(data.slice(1, -2)));
          const code = cloudCode.codeForText(text);
          if (code === data[length + 1] * 256 + data[length + 2]) return { receiving: true, code, text };
        } catch {
          // Retry on a later packet if the recovered bytes are invalid UTF-8.
        }
      }
      return { receiving: true };
    };
  }

  function gifComment(text) {
    const bytes = utf8.encode(comment + text);
    return Uint8Array.of(0x21, 0xfe, bytes.length, ...bytes, 0, 0x3b);
  }

  async function fromGif(file) {
    const header = new Uint8Array(await file.slice(0, 6).arrayBuffer());
    if (String.fromCharCode(...header) !== 'GIF89a') return null;
    // The exporter appends this bounded comment immediately before the trailer.
    const tail = new Uint8Array(await file.slice(-(comment.length + limit + 5)).arrayBuffer());
    if (tail.at(-2) !== 0 || tail.at(-1) !== 0x3b) return null;
    for (let start = 0; start < tail.length - 5; start++) {
      const length = tail.length - start - 5;
      if (tail[start] !== 0x21 || tail[start + 1] !== 0xfe || tail[start + 2] !== length) continue;
      try {
        const value = decoder.decode(tail.subarray(start + 3, tail.length - 2));
        if (value.startsWith(comment)) {
          const text = value.slice(comment.length);
          if (encode(text)) return { text, code: cloudCode.codeForText(text) };
        }
      } catch {
        return null;
      }
    }
    return null;
  }

  return { limit, frameDuration, marker, isMarker, encode, blendAt, receive, gifComment, fromGif };
})();
