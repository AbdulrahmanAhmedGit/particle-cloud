const cloudCode = (() => {
    const formatCode = (code) => `0x${code.toString(16).toUpperCase().padStart(4, '0')}`;
    const qrPrefix = 'PARTICLE-CLOUD:V1:';

    const textLimit = 180;
    const textPrefix = 'PARTICLE-CLOUD:V2:';
    const textEncoder = new TextEncoder();

    function codeForText(text) {
        const bytes = textEncoder.encode(text);
        if (!bytes.length || bytes.length > textLimit) return null;
        let hash = 0x811c9dc5;
        for (const byte of bytes) hash = Math.imul(hash ^ byte, 0x01000193);
        return ((hash >>> 16) ^ hash) & 0xffff;
    }

    function qrPayload(code, text = '') {
        if (!text) return qrPrefix + formatCode(code).slice(2);
        return textPrefix + btoa(String.fromCharCode(...textEncoder.encode(text)));
    }

    function parseQrPayload(payload) {
        if (payload?.startsWith(qrPrefix)) {
            const hex = payload.slice(qrPrefix.length);
            return /^[\dA-F]{4}$/.test(hex) ? { code: Number.parseInt(hex, 16) } : null;
        }
        if (!payload?.startsWith(textPrefix)) return null;
        const encoded = payload.slice(textPrefix.length);
        if (!encoded.length || encoded.length > 4 * Math.ceil(textLimit / 3)) return null;
        try {
            const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
            const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
            const code = codeForText(text);
            return code === null ? null : { code, text };
        } catch {
            return null;
        }
    }

    // Local brightness differences carry data across the cloud's texture.
    const radius = 153;
    const pilotCount = 24;
    const symbolCount = 42;
    // Shortened BCH(63,45,7). The 24 message bits hold a 16-bit code and an 8-bit check.
    const generator = 0x782cfn;
    const parityBits = 18n;
    const positions = [];
    let corrections;
    let bitSyndromes;
    let seed = 0x43d891a5;

    function random() {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        return (seed >>> 0) / 0x100000000;
    }

    for (let row = -5; row <= 5; row++) {
        for (let column = -5; column <= 5; column++) {
            const x = column * 29;
            const y = row * 29;
            if (Math.hypot(x, y) > 135) continue;
            const angle = random() * 2 * Math.PI;
            positions.push({
                x: x + (random() - 0.5) * 10,
                y: y + (random() - 0.5) * 10,
                dx: 8.4 * Math.cos(angle),
                dy: 8.4 * Math.sin(angle),
                sign: random() < 0.5 ? -1 : 1,
            });
        }
    }
    for (let index = positions.length - 1; index > 0; index--) {
        const other = Math.floor(random() * (index + 1));
        [positions[index], positions[other]] = [positions[other], positions[index]];
    }

    function checksum(code) {
        let crc = 0x9B;
        for (let bit = 15; bit >= 0; bit--) {
            const feedback = ((crc >>> 7) ^ (code >>> bit)) & 1;
            crc = ((crc << 1) & 255) ^ (feedback ? 0x07 : 0);
        }
        return crc;
    }

    function syndrome(word) {
        for (let shift = BigInt(symbolCount - 1) - parityBits; shift >= 0n; shift--) {
            if (word & (1n << (shift + parityBits))) word ^= generator << shift;
        }
        return Number(word);
    }

    function buildCorrections() {
        const syndromes = bitSyndromes ??= Array.from({ length: symbolCount }, (_, bit) => syndrome(1n << BigInt(bit)));
        const table = new Uint32Array(1 << Number(parityBits));
        for (let a = 0; a < syndromes.length; a++) {
            table[syndromes[a]] = a + 1;
            for (let b = 0; b < a; b++) {
                table[syndromes[a] ^ syndromes[b]] = (a + 1) | ((b + 1) << 6);
                for (let c = 0; c < b; c++) {
                    table[syndromes[a] ^ syndromes[b] ^ syndromes[c]] = (a + 1) | ((b + 1) << 6) | ((c + 1) << 12);
                }
            }
        }
        return table;
    }

    function createTexture(code, stableGrains = false) {
        const texture = document.createElement('canvas');
        texture.width = texture.height = 360;
        const brush = texture.getContext('2d');
        const center = texture.width / 2;
        const envelope = brush.createRadialGradient(center, center, 56, center, center, 172);
        envelope.addColorStop(0, '#e2f1fd');
        envelope.addColorStop(0.63, '#e9f5fd');
        envelope.addColorStop(0.84, '#f2f8fe');
        envelope.addColorStop(1, '#ffffff00');
        brush.fillStyle = envelope;
        brush.fillRect(0, 0, texture.width, texture.height);

        const mask = document.createElement('canvas');
        mask.width = mask.height = texture.width;
        const dye = mask.getContext('2d');
        const data = BigInt((code << 8) | checksum(code)) << parityBits;
        const payload = data | BigInt(syndrome(data));
        const support = stableGrains ? document.createElement('canvas') : null;
        if (support) support.width = support.height = texture.width;
        const fixed = support?.getContext('2d');

        function stamp(dye, point, sign) {
            const x = center + point.x + sign * point.dx;
            const y = center + point.y + sign * point.dy;
            dye.save();
            dye.translate(x, y);
            dye.rotate(Math.atan2(point.dy, point.dx));
            dye.scale(0.8, 1.29);
            const ink = dye.createRadialGradient(0, 0, 0, 0, 0, 13);
            ink.addColorStop(0, '#0000009c');
            ink.addColorStop(0.42, '#00000060');
            ink.addColorStop(1, '#00000000');
            dye.fillStyle = ink;
            dye.fillRect(-13, -13, 26, 26);
            dye.restore();
        }
        positions.slice(0, pilotCount + symbolCount).forEach((point, index) => {
            const sign = index < pilotCount
                ? point.sign
                : (payload & (1n << BigInt(pilotCount + symbolCount - 1 - index))) ? 1 : -1;
            stamp(dye, point, sign);
            if (fixed) {
                stamp(fixed, point, sign);
                if (index >= pilotCount) stamp(fixed, point, -sign);
            }
        });
        const footprint = fixed?.getImageData(0, 0, texture.width, texture.height).data;
        // Render that density as fine grains so the payload looks like the rest of the cloud.
        const density = dye.getImageData(0, 0, mask.width, mask.height).data;
        const grains = brush.createImageData(mask.width, mask.height);
        let noise = 0x1b873593;
        for (let index = 0; index < density.length; index += 4) {
            noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
            const amount = density[index + 3];
            if (footprint) {
                // A fixed grain field carries the visible structure. Vary only
                // its ink strength, keeping pigment present on both sides.
                const base = footprint[index + 3];
                if (!base) continue;
                const weight = (noise >>> 24) < base ? 1 : 0.24;
                grains.data[index] = 50;
                grains.data[index + 1] = 141;
                grains.data[index + 2] = 218;
                grains.data[index + 3] = weight * (0.46 * base + 0.55 * amount);
                continue;
            }
            if (amount === 0) continue;
            const darkGrain = (noise >>> 24) < amount;
            grains.data[index] = 52;
            grains.data[index + 1] = 140;
            grains.data[index + 2] = 216;
            grains.data[index + 3] = darkGrain ? 106 + Math.floor(amount * 0.37) : Math.floor(amount * 0.23);
        }
        dye.putImageData(grains, 0, 0);
        brush.drawImage(mask, 0, 0);
        return texture;
    }

    function measureFrame({ data, width, height }, channel) {
        const stride = width + 1;
        const sums = new Float64Array(stride * (height + 1));
        const histogram = new Uint32Array(256);
        for (let y = 0; y < height; y++) {
            let row = 0;
            for (let x = 0; x < width; x++) {
                const offset = 4 * (y * width + x);
                const r = data[offset], g = data[offset + 1], b = data[offset + 2];
                let value = (54 * r + 183 * g + 19 * b) >>> 8;
                if (channel === 'chroma') value = 255 - (Math.max(r, g, b) - Math.min(r, g, b));
                if (channel === 'blue') value = 255 - Math.round(Math.max(0, b - r) * 0.5);
                histogram[value]++;
                row += value;
                sums[(y + 1) * stride + x + 1] = row + sums[y * stride + x + 1];
            }
        }
        let white = 255, bright = 0;
        while (white > 0 && bright < width * height * 0.02) bright += histogram[white--];

        function mean(x, y, half) {
            const x0 = Math.max(0, Math.min(width, Math.round(x - half)));
            const x1 = Math.max(0, Math.min(width, Math.round(x + half)));
            const y0 = Math.max(0, Math.min(height, Math.round(y - half)));
            const y1 = Math.max(0, Math.min(height, Math.round(y + half)));
            if (x1 === x0 || y1 === y0) return 255;
            return (sums[y1 * stride + x1] - sums[y0 * stride + x1] - sums[y1 * stride + x0] + sums[y0 * stride + x0])
                / ((x1 - x0) * (y1 - y0));
        }

        return { mean, white };
    }

    function findClouds(image, { mean, white }) {
        const { width, height } = image;
        const step = Math.max(3, Math.round(Math.min(width, height) / 115));
        const columns = Math.floor(width / step), rows = Math.floor(height / step);
        const mask = new Uint8Array(columns * rows);
        const queue = new Int32Array(mask.length);
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const x = (column + 0.5) * step, y = (row + 0.5) * step;
                const value = mean(x, y, step * 1.5);
                const area = mean(x, y, step * 4);
                if (value < white - 6 && value > white - 78 && area > white - 65) {
                    mask[row * columns + column] = 1;
                }
            }
        }

        const candidates = [];
        for (let start = 0; start < mask.length; start++) {
            if (!mask[start]) continue;
            queue[0] = start;
            mask[start] = 0;
            let count = 1, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
            for (let index = 0; index < count; index++) {
                const point = queue[index];
                const x = point % columns, y = Math.floor(point / columns);
                sx += x;
                sy += y;
                sxx += x * x;
                syy += y * y;
                sxy += x * y;
                for (const next of [x > 0 ? point - 1 : -1, x + 1 < columns ? point + 1 : -1, point - columns, point + columns]) {
                    if (!mask[next]) continue;
                    mask[next] = 0;
                    queue[count++] = next;
                }
            }
            if (count < 60 || count > mask.length * 0.85) continue;

            const x = sx / count, y = sy / count;
            const xx = sxx / count - x * x, yy = syy / count - y * y, xy = sxy / count - x * y;
            const determinant = xx * yy - xy * xy;
            if (determinant <= 0) continue;
            const root = Math.sqrt(determinant);
            const fill = count / (4 * Math.PI * root);
            if (fill < 0.42 || Math.max(xx, yy) / root > 2.8 || step * Math.sqrt(root) < 12) continue;
            const scale = 2 * step / (radius * Math.sqrt(xx + yy + 2 * root));
            candidates.push({
                x: (x + 0.5) * step, y: (y + 0.5) * step,
                a: (xx + root) * scale, b: xy * scale, d: (yy + root) * scale,
                area: count,
            });
        }
        return candidates.sort((a, b) => b.area - a.area).slice(0, 4);
    }

    function sampler(mean, cloud, pose) {
        const { angle, scale, offsetX, offsetY, skewX, skewY, aspect } = pose;
        const c = Math.cos(angle) * scale, s = Math.sin(angle) * scale;
        const a = cloud.a * c + cloud.b * s, b = -cloud.a * s + cloud.b * c;
        const d = cloud.b * c + cloud.d * s, e = -cloud.b * s + cloud.d * c;
        const x = cloud.x + offsetX, y = cloud.y + offsetY;
        const half = Math.max(1, 3.8 * scale * Math.sqrt(cloud.a * cloud.d - cloud.b * cloud.b));

        function at(px, py) {
            const w = 1 + (px * skewX + py * skewY) / radius;
            return mean(x + (a * px * aspect + b * py / aspect) / w, y + (d * px * aspect + e * py / aspect) / w, half);
        }

        return (point) => at(point.x - point.dx, point.y - point.dy) - at(point.x + point.dx, point.y + point.dy);
    }

    function pilotScore(mean, cloud, pose) {
        const sample = sampler(mean, cloud, pose);
        let correlation = 0, energy = 0;
        for (let index = 0; index < pilotCount; index++) {
            const point = positions[index];
            const contrast = sample(point);
            correlation += contrast * point.sign;
            energy += contrast * contrast;
        }
        return correlation / Math.sqrt(pilotCount * (energy + 9 * pilotCount));
    }

    const poseSteps = [['angle', 0.065], ['scale', 0.055], ['skewX', 0.065], ['skewY', 0.065], ['aspect', 0.052]];

    function refine(mean, cloud, initial) {
        let pose = initial, score = pilotScore(mean, cloud, initial);
        const step = Math.max(1.2, 3.8 * Math.sqrt(cloud.a * cloud.d - cloud.b * cloud.b));
        const fields = [['offsetX', step], ['offsetY', step], ...poseSteps];
        for (const multiplier of [2, 1.2, 0.72, 0.42, 0.24]) {
            for (const [key, amount] of fields) {
                const value = pose[key];
                for (const direction of [-1, 1]) {
                    const next = { ...pose, [key]: value + direction * multiplier * amount };
                    const scored = pilotScore(mean, cloud, next);
                    if (scored > score) {
                        pose = next;
                        score = scored;
                    }
                }
            }
        }
        return { pose, score };
    }

    function search(mean, cloud, previous) {
        if (previous && Math.hypot(previous.cloud.x - cloud.x, previous.cloud.y - cloud.y) < radius * cloud.a * 0.32) {
            const tracked = refine(mean, cloud, previous.pose);
            if (tracked.score > 0.9) return [tracked];
        }

        const shortlist = [];
        for (const scale of [0.68, 0.77, 0.86, 0.95, 1.04, 1.14, 1.25, 1.38, 1.52]) {
            for (let angle = 0; angle < 2 * Math.PI; angle += Math.PI / 32) {
                const pose = { angle, scale, offsetX: 0, offsetY: 0, skewX: 0, skewY: 0, aspect: 1 };
                const score = pilotScore(mean, cloud, pose);
                if (score > 0.34) shortlist.push({ pose, score });
            }
        }

        return shortlist.sort((a, b) => b.score - a.score).slice(0, 9)
            .map(({ pose }) => refine(mean, cloud, pose)).sort((a, b) => b.score - a.score);
    }

    function readSamples(mean, cloud, pose) {
        const sample = sampler(mean, cloud, pose);
        return Float32Array.from({ length: symbolCount }, (_, bit) => sample(positions[pilotCount + bit]));
    }

    function decode(samples, soft = false) {
        const mean = samples.reduce((sum, contrast) => sum + Math.abs(contrast), 0) / symbolCount;
        if (mean < 0.15) return null;
        let payload = 0n;
        for (const contrast of samples) payload = (payload << 1n) | (contrast > 0 ? 1n : 0n);
        const error = syndrome(payload);
        corrections ??= buildCorrections();
        let best = null, bestCost = (soft ? 3.2 : 2.6) * mean, alternateCost = Infinity;

        function consider(initialError, first = -1, second = -1) {
            let flips = corrections[initialError];
            if (initialError && !flips) return;
            let word = payload;
            if (first >= 0) word ^= 1n << BigInt(first);
            if (second >= 0) word ^= 1n << BigInt(second);
            while (flips) {
                word ^= 1n << BigInt((flips & 63) - 1);
                flips >>>= 6;
            }
            const data = Number(word >> parityBits);
            const code = data >>> 8;
            if (code === best || (data & 255) !== checksum(code)) return;
            let cost = 0, changed = word ^ payload;
            for (let bit = 0; changed; bit++, changed >>= 1n) {
                if (changed & 1n) cost += Math.abs(samples[symbolCount - 1 - bit]);
            }
            if (cost < bestCost) {
                if (best !== null) alternateCost = bestCost;
                best = code;
                bestCost = cost;
            } else if (cost < alternateCost) {
                alternateCost = cost;
            }
        }

        consider(error);
        if (best !== null || !soft) return best;
        const weakest = Array.from(samples, (sample, index) => ({ magnitude: Math.abs(sample), bit: symbolCount - 1 - index }))
            .sort((a, b) => a.magnitude - b.magnitude).slice(0, 8);
        for (const [index, { bit: first }] of weakest.entries()) {
            const adjusted = error ^ bitSyndromes[first];
            consider(adjusted, first);
            for (const { bit: second } of weakest.slice(index + 1)) {
                consider(adjusted ^ bitSyndromes[second], first, second);
            }
        }
        return alternateCost - bestCost >= 0.2 * mean ? best : null;
    }

    function combineEvidence(recent) {
        if (recent.length < 3) return null;
        const newest = recent.at(-1);
        const combined = new Float32Array(symbolCount);
        let totalWeight = 0, count = 0;
        for (const { score, samples, time } of recent) {
            if (newest.time - time > 180) continue;
            let dot = 0, energy = 0, referenceEnergy = 0, magnitude = 0;
            for (let bit = 0; bit < symbolCount; bit++) {
                const value = samples[bit], reference = newest.samples[bit];
                dot += value * reference;
                energy += value ** 2;
                referenceEnergy += reference ** 2;
                magnitude += Math.abs(value);
            }
            // Pilot alignment says nothing about which word was on the display.
            if (magnitude < 2 * symbolCount || dot < 0.72 * Math.sqrt(energy * referenceEnergy)) continue;
            const weight = (score - 0.5) ** 2;
            totalWeight += weight;
            count++;
            for (let bit = 0; bit < symbolCount; bit++) {
                combined[bit] += weight * Math.max(-2, Math.min(2, samples[bit] * symbolCount / magnitude));
            }
        }
        return count >= 3 && totalWeight ? decode(combined.map((contrast) => contrast / totalWeight), true) : null;
    }

    function scanCrop(image, location) {
        // Begin with the registered pose mapped from preview to crop pixels.
        const { cloud, pose } = location;
        for (const channel of new Set([location.channel, 'light', 'chroma', 'blue'])) {
            const { mean } = measureFrame(image, channel);
            const tracked = refine(mean, cloud, pose);
            if (tracked.score < 0.67) continue;
            const code = decode(readSamples(mean, cloud, tracked.pose), tracked.score > 0.8);
            if (code !== null) return code;
        }
        return scanCloud(image).code;
    }

    function scanChannel(image, previous, channel) {
        const frame = measureFrame(image, channel);
        const candidates = findClouds(image, frame);
        let evidence = null;
        for (const cloud of candidates) {
            const tracking = previous?.width === image.width && previous.height === image.height ? previous : null;
            for (const { pose, score } of search(frame.mean, cloud, tracking)) {
                if (score < 0.62) break;
                const samples = readSamples(frame.mean, cloud, pose);
                const location = { cloud, pose, score, samples, channel, width: image.width, height: image.height };
                if (!evidence || score > evidence.score) evidence = location;
                if (score < 0.67) continue;
                const code = decode(samples, score > 0.8);
                if (code !== null) return { code, aligned: true, evidence: location };
            }
        }
        return { code: null, aligned: evidence !== null, evidence };
    }

    function scanCloud(image, previous) {
        let best = scanChannel(image, previous, 'light');
        if (best.code !== null) return best;

        // Skip chromatic passes when the preview has too few colorful pixels.
        let chroma = 0, blue = 0;
        const step = Math.max(1, Math.floor(image.width / 90));
        for (let y = 0; y < image.height; y += step) {
            for (let x = 0; x < image.width; x += step) {
                const i = 4 * (y * image.width + x);
                const r = image.data[i], g = image.data[i + 1], b = image.data[i + 2];
                if (Math.max(r, g, b) - Math.min(r, g, b) > 12) chroma++;
                if (b - r > 12) blue++;
            }
        }
        for (const [channel, count] of [['chroma', chroma], ['blue', blue]]) {
            if (count < 12) continue;
            const result = scanChannel(image, previous, channel);
            if (result.code !== null) return result;
            if ((result.evidence?.score ?? 0) > (best.evidence?.score ?? 0)) best = result;
        }
        return best;
    }

    return { formatCode, textLimit, codeForText, qrPayload, parseQrPayload, createTexture, scanCloud, scanCrop, combineEvidence };
})();
