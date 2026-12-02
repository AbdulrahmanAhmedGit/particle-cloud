// A translucent shell seen through a layer of suspended grains. The projected
// folds accumulate pigment wherever the shell turns edge-on to the viewer.
function createParticleEngine(initialTexture, options = {}) {
  const size = 450;
  const layer = document.createElement('canvas');
  layer.width = layer.height = size;
  const brush = layer.getContext('2d');
  const carrier = document.createElement('canvas');
  carrier.width = carrier.height = size;
  const mix = carrier.getContext('2d');
  const raster = brush.createImageData(size, size);
  const density = new Float32Array(size * size);
  const count = options.particles ?? 24000;
  const points = new Float32Array(count * 4);
  let seed = options.seed ?? 0xf501d;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let i = 0; i < points.length; i += 4) {
    const z = 2 * random() - 1;
    const phi = 2 * Math.PI * random();
    const ring = Math.sqrt(1 - z * z);
    const shell = random() < (options.shell_fraction ?? 0.68);
    const radius = shell ? 127 + 7 * (random() + random() - 1)
      : 176 * Math.cbrt(random());
    points[i] = radius * ring * Math.cos(phi);
    points[i + 1] = radius * ring * Math.sin(phi);
    points[i + 2] = radius * z;
    points[i + 3] = (shell ? 1.15 : 0.53) * (0.45 + random());
  }

  for (let i = 0; i < raster.data.length; i += 4) {
    raster.data[i] = 25;
    raster.data[i + 1] = 128;
    raster.data[i + 2] = 218;
  }

  return function render(ctx, seconds, texture = initialTexture, previous = texture, blend = 1) {
    density.fill(0);
    const angle = seconds * (options.rotation ?? 0.105);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    for (let i = 0; i < points.length; i += 4) {
      const x = points[i], y = points[i + 1], z = points[i + 2];
      // Two spatial waves wrinkle the sheet. Neighbouring grains follow the
      // same field, so ridges travel continuously through the cloud.
      const wave = Math.sin(0.047 * y + 0.025 * z + seconds * 0.52);
      const fold = 1 + (options.fold ?? 1) * (0.115 * wave + 0.072 * Math.sin(0.042 * x - 0.038 * z + wave * 1.7 - seconds * 0.34));
      const depth = z * cos - x * sin;
      const px = 225 + (x * cos + z * sin) * fold + 4 * Math.sin(y / 40 + seconds * 0.3);
      const py = 225 + y * fold + depth * 0.09;
      const left = Math.floor(px), top = Math.floor(py);
      const dx = px - left, dy = py - top;
      const pixel = top * size + left;
      // Concentrate pigment along the curling front of the shell.
      const ridge = Math.max(0, wave) ** 3;
      const ink = points[i + 3] * (0.68 + depth / 490 + 0.75 * ridge);
      if (left < 0 || top < 0 || left >= size - 1 || top >= size - 1) continue;
      density[pixel] += ink * (1 - dx) * (1 - dy);
      density[pixel + 1] += ink * dx * (1 - dy);
      density[pixel + size] += ink * (1 - dx) * dy;
      density[pixel + size + 1] += ink * dx * dy;
    }
    for (let i = 0; i < density.length; i++) {
      raster.data[i * 4 + 3] = 215 * density[i] / (1.15 + density[i]);
    }
    brush.putImageData(raster, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    const left = (size - texture.width) / 2;
    const top = (size - texture.height) / 2;
    if (blend < 1 && previous !== texture) {
      // Interpolate premultiplied colors. Shared pigment and pilots retain
      // their brightness instead of darkening from overlapping two layers.
      mix.clearRect(0, 0, size, size);
      mix.globalCompositeOperation = 'source-over';
      mix.globalAlpha = 1 - blend;
      mix.drawImage(previous, left, top);
      mix.globalCompositeOperation = 'lighter';
      mix.globalAlpha = blend;
      mix.drawImage(texture, left, top);
      ctx.drawImage(carrier, 0, 0);
    } else {
      ctx.drawImage(texture, left, top);
    }
    ctx.drawImage(layer, 0, 0);
  };
}
