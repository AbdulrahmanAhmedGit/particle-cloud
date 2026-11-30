// Map the reference blue pigment and white paper to the selected endpoints.
function cloudColorMap(tint, background = '#ffffff', contrast = 1) {
    if (tint.toLowerCase() === '#1980da' && background.toLowerCase() === '#ffffff' && contrast === 1) return null;
    const rgb = hex => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
    const ink = rgb(tint), paper = rgb(background);
    const tables = [25, 128, 218].map((reference, channel) =>
        Uint8ClampedArray.from({length: 256}, (_, value) => {
            const coverage = Math.min(1, (255 - value) * contrast / (255 - reference));
            return paper[channel] + coverage * (ink[channel] - paper[channel]);
        }));
    return function apply(data) {
        const [red, green, blue] = tables;
        for (let i = 0; i < data.length; i += 4) {
            data[i] = red[data[i]];
            data[i + 1] = green[data[i + 1]];
            data[i + 2] = blue[data[i + 2]];
        }
    };
}
