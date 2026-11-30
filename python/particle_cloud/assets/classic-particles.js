function createClassicParticleEngine(options = {}) {
    const width = 450, height = 450, centerX = 225, centerY = 225;
    let seed = options.seed;
    const random = seed === undefined ? Math.random : () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const tau = Math.PI * 2;

    function makeParticle(color) {
        const sprite = document.createElement('canvas');
        sprite.width = sprite.height = 24;
        const brush = sprite.getContext('2d');
        const glow = brush.createRadialGradient(12, 12, 0, 12, 12, 12);
        glow.addColorStop(0, color);
        glow.addColorStop(0.35, color);
        glow.addColorStop(1, color + '00');
        brush.fillStyle = glow;
        brush.fillRect(0, 0, 24, 24);
        return sprite;
    }

    const sprites = ['#2377ca', '#258fe2', '#5faee7', '#9bcff2'].map(makeParticle);
    const tendrils = [
        { start: -2.85, length: 1.1, radius: 106, width: 12 },
        { start: -1.92, length: 1.55, radius: 131, width: 8 },
        { start: -0.37, length: 1.25, radius: 126, width: 12 },
        { start: 0.64, length: 1.46, radius: 143, width: 8 },
        { start: 2.03, length: 1.27, radius: 116, width: 12 },
        { start: 1.37, length: 1.84, radius: 64, width: 14 },
    ];

    function scatter() {
        return (random() + random() + random() - 1.5) / 0.5;
    }

    const dust = Array.from({ length: options.dust ?? 5250 }, (_, index) => {
        const drifting = index >= (options.dust ?? 5250) * 4050 / 5250;
        return {
            angle: random() * tau,
            radius: drifting ? 109 + 44 * random() ** 0.7 + 23 * scatter() : 134 * Math.sqrt(random()) + 14 * scatter(),
            phase: random() * tau,
            size: 1.05 + random() ** 1.6 * 2.3,
            opacity: (0.36 + 0.48 * random()) * (drifting ? 0.56 : 0.96),
            sprite: sprites[1 + Math.floor(random() * 3)],
        };
    });

    const filaments = tendrils.map((tendril, index) => ({
        ...tendril,
        particles: Array.from({ length: Math.round((index === 5 ? 660 : 810) * (options.filaments ?? 1)) }, () => {
            const progress = random();
            return {
                progress,
                lateral: scatter(),
                opacity: (0.4 + random() * 0.54) * Math.sin(Math.PI * progress) ** 0.55,
                size: 1.1 + random() ** 1.5 * 2.2,
                sprite: sprites[Math.floor(random() * 3)],
            };
        }),
    }));

    return function drawCloud(ctx, time, texture) {
        const seconds = time;
        const drift = 0.21 * Math.sin(seconds * 0.43) + seconds * 0.075;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, width, height);
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(drift * 0.78);
        ctx.drawImage(texture, -texture.width / 2, -texture.height / 2);
        ctx.restore();

        for (let wisp = 0; wisp < 3; wisp++) {
            const angle = wisp * 2.2 + drift;
            const x = centerX + 72 * Math.cos(angle);
            const y = centerY + 68 * Math.sin(angle);
            const mist = ctx.createRadialGradient(x, y, 0, x, y, 91);
            mist.addColorStop(0, '#81bdeb27');
            mist.addColorStop(0.48, '#aad4f318');
            mist.addColorStop(1, '#a1caf000');
            ctx.fillStyle = mist;
            ctx.fillRect(x - 91, y - 91, 182, 182);
        }

        for (const grain of dust) {
            const angle = grain.angle + drift + 0.15 * Math.sin(grain.radius / 28 + seconds * 0.78 + grain.angle * 2);
            const wrinkle = 1 + 0.08 * Math.sin(3 * angle + seconds * 0.54) + 0.05 * Math.cos(5 * angle - seconds * 0.39);
            const radius = grain.radius * wrinkle + 3.6 * Math.sin(grain.phase + seconds * 1.12);
            const x = centerX + radius * Math.cos(angle);
            const y = centerY + radius * Math.sin(angle);
            ctx.globalAlpha = grain.opacity;
            ctx.drawImage(grain.sprite, x - grain.size / 2, y - grain.size / 2, grain.size, grain.size);
        }

        for (const [index, filament] of filaments.entries()) {
            const phase = index * 1.33 + seconds * 0.72;
            if (index === 1 || index === 3 || index === 5) {
                ctx.beginPath();
                for (let step = 0; step <= 30; step++) {
                    const along = 0.11 + 0.76 * step / 30;
                    const angle = filament.start + along * filament.length + drift;
                    const bend = 9 * Math.sin(along * 6.5 + phase) + 4 * Math.cos(along * 15 + phase * 0.61);
                    const x = centerX + (filament.radius + bend) * Math.cos(angle);
                    const y = centerY + (filament.radius + bend) * Math.sin(angle);
                    ctx.lineTo(x, y);
                }
                ctx.lineCap = 'round';
                ctx.globalAlpha = 0.12;
                ctx.lineWidth = 7;
                ctx.strokeStyle = '#5ba8e5';
                ctx.stroke();
                ctx.globalAlpha = 0.13;
                ctx.lineWidth = 2.4;
                ctx.strokeStyle = '#2485d7';
                ctx.stroke();
            }
            for (const grain of filament.particles) {
                const along = grain.progress;
                const angle = filament.start + along * filament.length + drift + 0.07 * grain.lateral;
                const width = filament.width * (0.4 + 0.6 * Math.sin(Math.PI * along));
                const ripple = 9 * Math.sin(along * 6.5 + phase) + 4 * Math.cos(along * 15 + phase * 0.61);
                const radius = filament.radius + ripple + grain.lateral * width;
                const x = centerX + radius * Math.cos(angle);
                const y = centerY + radius * Math.sin(angle);
                ctx.globalAlpha = grain.opacity;
                ctx.drawImage(grain.sprite, x - grain.size / 2, y - grain.size / 2, grain.size, grain.size);
            }
        }

        ctx.globalAlpha = 1;
    };
}
