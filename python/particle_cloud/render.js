async ({text, word, options: o, module}) => {
  const {GIFEncoder, quantize, applyPalette} = await import('data:text/javascript;base64,' + module);
  const words = text === undefined ? [word] : cloudMessage.encode(text, o.repair);
  const classic = o.style === 'classic' || (o.style === 'auto' && text === undefined);
  const render = classic ? createClassicParticleEngine(o) : createParticleEngine(undefined, o);
  const cache = new Map();
  const textures = words.map(w => {
    if (!cache.has(w)) cache.set(w, cloudCode.createTexture(w, words.length > 1));
    return cache.get(w);
  });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = o.size;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  const frames = words.length === 1 ? o.frames : words.length * o.packet_ms / o.frame_ms;
  const gif = GIFEncoder();
  const recolor = cloudColorMap(o.tint, o.background, o.contrast);
  let palette;
  for (let i = 0; i < frames; i++) {
    const t = (i + 0.5) * o.frame_ms;
    const index = Math.floor(t / o.packet_ms) % words.length;
    const phase = t % o.packet_ms;
    const blend = words.length > 1 ? cloudMessage.blendAt(phase, o.blend_ms) : 1;
    ctx.resetTransform();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,o.size,o.size);
    ctx.translate(o.size/2,o.size/2);
    ctx.scale(o.size * o.zoom/450,o.size * o.zoom/450);
    ctx.translate(-225,-225);
    const time = words.length > 1 ? t / 1000 : 3 * (1 - Math.cos(2*Math.PI*i/frames));
    render(ctx, time * o.motion, textures[index], textures[(index+words.length-1)%words.length], blend);
    const {data} = ctx.getImageData(0,0,o.size,o.size);
    if (recolor) recolor(data);
    if (!palette) palette = quantize(data,o.palette);
    gif.writeFrame(applyPalette(data,palette),o.size,o.size,{
      palette:i===0 ? palette : undefined, delay:o.frame_ms, repeat:o.repeat
    });
  }
  gif.finish();
  const bytes = gif.bytes();
  const parts = text !== undefined && o.embed_text
    ? [bytes.subarray(0,-1),cloudMessage.gifComment(text)] : [bytes];
  const reader = new FileReader();
  const done = new Promise((resolve,reject) => {
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(reader.error);
  });
  reader.readAsDataURL(new Blob(parts));
  return done;
}
