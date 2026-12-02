export type FormationPhase =
  | 'idle'
  | 'dispersing'
  | 'suspended'
  | 'gathering'
  | 'settling'
  | 'settled';
export type FormationMode = 'intro' | 'replay';
export type ParticleStratum = 'filament' | 'grain' | 'bokeh';

export interface FormationState {
  phase: FormationPhase;
  /** Normalized outward expansion distance: 0 = home inside specimen, 1 = full hero field. */
  scatterAmount: number;
  /** Outward-vs-inward phase parameter creating asymmetric non-backtracking spiral paths. */
  phaseTwist: number;
  /** Opacity of the hidden dipole optical texture inside the specimen (0..1). */
  textureAlpha: number;
  /** Rotational vortex angle (radians) around the specimen center. */
  swirlAngle: number;
  /** Global opacity multiplier for the hero-wide dispersion canvas. */
  ambientAlpha: number;
  /** Normalized timeline progress (0..1). */
  progress: number;
  /** Convergence optical wave progress (0..1) near the end of gathering. */
  lockWave: number;
  /** Velocity streak intensity multiplier (0..1). */
  streakIntensity: number;
  /** Opacity multiplier (0..1) for smooth ribbon threads connecting tendril streams. */
  ribbonAlpha: number;
}

export interface AmbientParticle {
  stratum: ParticleStratum;
  tendrilIndex: number;
  tendrilOrder: number;
  homeAngle: number;
  homeRadiusNorm: number;
  scatterX: number;
  scatterY: number;
  arcSign: number;
  arcStrength: number;
  stagger: number;
  size: number;
  opacity: number;
  colorIndex: number;
  driftPhase: number;
  driftSpeed: number;
  spiralTurns: number;
}

export interface PointerWakeInput {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  strength: number;
}

export interface AmbientParticlePosition {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
  streak: number;
}

export const FORMATION_DURATION_MS = 4200;

const TAU = Math.PI * 2;
export const TENDRIL_ANCHORS = [-2.85, -1.92, -0.37, 0.64, 2.03, 1.37] as const;

function clamp01(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

function easeOutQuart(t: number): number {
  const u = clamp01(t);
  return 1 - (1 - u) ** 4;
}

function easeInOutQuart(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 8 * u ** 4 : 1 - ((-2 * u + 2) ** 4) / 2;
}

function easeOutCubic(t: number): number {
  const u = clamp01(t);
  return 1 - (1 - u) ** 3;
}

/**
 * Smooth 2D divergence-free curl-like velocity field for ink-in-water suspension.
 */
export function sampleCurlFlow(
  nx: number,
  ny: number,
  timeSec: number,
): { fx: number; fy: number } {
  const sx = nx * 4.2 + timeSec * 0.44;
  const sy = ny * 4.2 - timeSec * 0.36;
  const fx =
    Math.sin(sy) * 0.66 + Math.cos(nx * 6.4 - ny * 3.1 + timeSec * 0.72) * 0.34;
  const fy =
    Math.cos(sx) * 0.66 - Math.sin(ny * 6.0 + nx * 2.9 - timeSec * 0.65) * 0.34;
  return { fx, fy };
}

/**
 * Pure state machine driving the hero scatter-and-gather optical choreography.
 * Total timeline (4200ms):
 *  -    0..1150ms (dispersing): Vortex burst & coiled tendril ribbons uncoiling across hero
 *  - 1150..1950ms (suspended):  Living curl-noise drift across hero space
 *  - 1950..3850ms (gathering):  Asymmetric helical return streams + velocity streaks + lock pulse
 *  - 3850..4200ms (settling):   Soft harmonic ring fading smoothly into 0xB230
 */
export function computeFormationState(
  elapsedMs: number,
  _mode: FormationMode = 'intro',
  reducedMotion = false,
): FormationState {
  if (reducedMotion || elapsedMs >= FORMATION_DURATION_MS) {
    return {
      phase: 'settled',
      scatterAmount: 0,
      phaseTwist: 0,
      textureAlpha: 1,
      swirlAngle: 0,
      ambientAlpha: 0,
      progress: 1,
      lockWave: 0,
      streakIntensity: 0,
      ribbonAlpha: 0,
    };
  }

  const t = Math.max(0, elapsedMs);
  const progress = clamp01(t / FORMATION_DURATION_MS);

  if (t < 1150) {
    const u = t / 1150;
    const e = easeOutQuart(u);
    const burst = Math.sin(Math.PI * clamp01(u * 1.15));
    return {
      phase: 'dispersing',
      scatterAmount: e,
      phaseTwist: e * 0.92,
      textureAlpha: Math.max(0, 1 - easeOutCubic(u * 1.65)),
      swirlAngle: e * 1.35,
      ambientAlpha: clamp01(u * 3.8),
      progress,
      lockWave: 0,
      streakIntensity: 0.4 + 0.6 * burst,
      ribbonAlpha: 0.35 + 0.65 * burst,
    };
  }

  if (t < 1950) {
    const driftU = (t - 1150) / 800;
    const floatBreath = Math.sin(driftU * Math.PI);
    return {
      phase: 'suspended',
      scatterAmount: 1,
      phaseTwist: 0.92 + driftU * 0.28,
      textureAlpha: 0,
      swirlAngle: 1.35 + driftU * 0.35,
      ambientAlpha: 1,
      progress,
      lockWave: 0,
      streakIntensity: 0.18 + 0.14 * floatBreath,
      ribbonAlpha: 0.55 + 0.25 * floatBreath,
    };
  }

  if (t < 3850) {
    const gatherU = clamp01((t - 1950) / 1900);
    const e = easeInOutQuart(gatherU);
    const scatterAmount = 1 - e;
    const returnArc = Math.sin(Math.PI * gatherU);
    const textureAlpha = gatherU < 0.46 ? 0 : easeOutCubic((gatherU - 0.46) / 0.54);
    const ambientAlpha = gatherU < 0.8 ? 1 : clamp01(1 - (gatherU - 0.8) / 0.2);
    const lockWave = gatherU < 0.72 ? 0 : clamp01((gatherU - 0.72) / 0.28);

    return {
      phase: 'gathering',
      scatterAmount,
      phaseTwist: 1.2 + returnArc * 1.4,
      textureAlpha,
      swirlAngle: 1.7 * (1 - e) - returnArc * 0.7,
      ambientAlpha,
      progress,
      lockWave,
      streakIntensity: 0.28 + 0.72 * returnArc,
      ribbonAlpha: 0.25 + 0.75 * returnArc,
    };
  }

  const settleU = clamp01((t - 3850) / (FORMATION_DURATION_MS - 3850));
  const settleEase = easeOutCubic(settleU);
  return {
    phase: 'settling',
    scatterAmount: 0,
    phaseTwist: 0,
    textureAlpha: 1,
    swirlAngle: 0,
    ambientAlpha: Math.max(0, 0.2 * (1 - settleEase)),
    progress,
    lockWave: 1 - settleEase,
    streakIntensity: 0,
    ribbonAlpha: 0,
  };
}

export function computeParticleScatter(globalScatter: number, stagger: number): number {
  if (globalScatter <= 0) return 0;
  if (globalScatter >= 1) return 1;
  const s = clamp01(stagger * 0.36);
  return clamp01((globalScatter - s) / (1 - s));
}

function createSeededRandom(seedInput: number): () => number {
  let seed = seedInput >>> 0;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function createAmbientDispersionParticles(
  count = 760,
  seed = 0x51a77e12,
): AmbientParticle[] {
  const rand = createSeededRandom(seed);
  const result: AmbientParticle[] = [];
  const filamentTotal = Math.round(count * 0.32);
  const grainTotal = Math.round(count * 0.56);

  for (let i = 0; i < count; i++) {
    const stratum: ParticleStratum =
      i < filamentTotal ? 'filament' : i < filamentTotal + grainTotal ? 'grain' : 'bokeh';
    const tendrilIndex = i % TENDRIL_ANCHORS.length;
    const anchorAngle = TENDRIL_ANCHORS[tendrilIndex];
    const tendrilOrder =
      stratum === 'filament'
        ? Math.floor(i / TENDRIL_ANCHORS.length) / Math.max(1, Math.floor(filamentTotal / TENDRIL_ANCHORS.length))
        : rand();

    let scatterX: number;
    let scatterY: number;
    let homeAngle: number;
    let homeRadiusNorm: number;

    if (stratum === 'filament') {
      // Ordered beads along 6 sweeping spiral tendril ribbons across full viewport
      const ribbonSpan = 0.14 + 0.82 * tendrilOrder;
      const ribbonAngle = anchorAngle + ribbonSpan * 1.35 + (rand() - 0.5) * 0.18;
      scatterX = clamp01(0.5 + Math.cos(ribbonAngle) * (0.2 + ribbonSpan * 0.3));
      scatterY = clamp01(0.46 + Math.sin(ribbonAngle) * (0.2 + ribbonSpan * 0.28));
      homeAngle = anchorAngle + tendrilOrder * 0.48 + (rand() - 0.5) * 0.2;
      homeRadiusNorm = 0.38 + 0.58 * tendrilOrder;
    } else if (stratum === 'bokeh') {
      scatterX = 0.05 + rand() * 0.9;
      scatterY = 0.06 + rand() * 0.88;
      homeAngle = rand() * TAU;
      homeRadiusNorm = 0.22 + 0.78 * Math.sqrt(rand());
    } else {
      scatterX = 0.02 + rand() * 0.96;
      scatterY = 0.03 + rand() * 0.94;
      homeAngle = rand() * TAU;
      homeRadiusNorm = 0.1 + 0.9 * Math.sqrt(rand());
    }

    const size =
      stratum === 'bokeh'
        ? 14 + rand() * 16
        : stratum === 'filament'
          ? 3.4 + rand() ** 1.1 * 4.0
          : 2.6 + rand() ** 1.25 * 4.4;

    const opacity =
      stratum === 'bokeh'
        ? 0.12 + rand() * 0.12
        : stratum === 'filament'
          ? 0.65 + rand() * 0.33
          : 0.5 + rand() * 0.45;

    result.push({
      stratum,
      tendrilIndex,
      tendrilOrder,
      homeAngle,
      homeRadiusNorm,
      scatterX,
      scatterY,
      arcSign: stratum === 'filament' ? (tendrilIndex % 2 === 0 ? 1 : -1) : rand() < 0.5 ? -1 : 1,
      arcStrength: stratum === 'filament' ? 58 + rand() * 76 : 36 + rand() * 108,
      stagger:
        stratum === 'filament'
          ? 0.08 + (tendrilIndex / TENDRIL_ANCHORS.length) * 0.36 + tendrilOrder * 0.26
          : rand(),
      size,
      opacity,
      colorIndex:
        stratum === 'bokeh'
          ? 2 + Math.floor(rand() * 2)
          : stratum === 'filament'
            ? Math.floor(rand() * 3)
            : Math.floor(rand() * 4),
      driftPhase: rand() * TAU,
      driftSpeed: 0.95 + rand() * 1.4,
      spiralTurns: stratum === 'filament' ? 0.6 + rand() * 0.3 : 0.25 + rand() * 0.5,
    });
  }

  return result;
}

function mapResponsiveScatterCoords(
  p: AmbientParticle,
  heroWidth: number,
  heroHeight: number,
): { farBaseX: number; farBaseY: number } {
  // On portrait mobile viewports, sweep particles higher across the headline & open sky
  // so dispersion clearly rises out of the lower specimen card and fills the mobile screen.
  const isPortrait = heroHeight > heroWidth * 1.15;
  if (!isPortrait) {
    return {
      farBaseX: p.scatterX * heroWidth,
      farBaseY: p.scatterY * heroHeight,
    };
  }
  const biasedY =
    p.stratum === 'filament'
      ? 0.06 + (p.scatterY ** 1.22) * 0.72
      : 0.04 + (p.scatterY ** 1.15) * 0.86;
  return {
    farBaseX: (0.04 + p.scatterX * 0.92) * heroWidth,
    farBaseY: biasedY * heroHeight,
  };
}

function evalCorePosition(
  p: AmbientParticle,
  globalScatter: number,
  swirlAngle: number,
  phaseTwist: number,
  timeSec: number,
  heroWidth: number,
  heroHeight: number,
  targetCx: number,
  targetCy: number,
  targetRadius: number,
): { x: number; y: number; localScatter: number } {
  const localScatter = computeParticleScatter(globalScatter, p.stagger);

  const angle = p.homeAngle + swirlAngle;
  const r = p.homeRadiusNorm * targetRadius;
  const homeX = targetCx + Math.cos(angle) * r;
  const homeY = targetCy + Math.sin(angle) * r;

  const { farBaseX, farBaseY } = mapResponsiveScatterCoords(p, heroWidth, heroHeight);
  const curl = sampleCurlFlow(p.scatterX, p.scatterY, timeSec);
  const driftAmp = p.stratum === 'bokeh' ? 30 : 22;
  const farX =
    farBaseX +
    curl.fx * driftAmp * localScatter +
    Math.sin(timeSec * p.driftSpeed + p.driftPhase) * 9 * localScatter;
  const farY =
    farBaseY +
    curl.fy * driftAmp * localScatter +
    Math.cos(timeSec * p.driftSpeed * 0.89 + p.driftPhase) * 9 * localScatter;

  const dx = farX - homeX;
  const dy = farY - homeY;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;

  const arcProfile = Math.sin(Math.PI * localScatter);
  const dynamicSign = Math.cos(phaseTwist * p.spiralTurns) >= 0 ? p.arcSign : -p.arcSign;
  const arcOffset = arcProfile * p.arcStrength * (0.7 + 0.35 * Math.sin(phaseTwist)) * dynamicSign;

  const spiralAngle = arcProfile * 0.52 * p.arcSign * (0.6 + 0.4 * phaseTwist);
  const cosS = Math.cos(spiralAngle);
  const sinS = Math.sin(spiralAngle);
  const rx = dx * localScatter;
  const ry = dy * localScatter;
  const rotX = rx * cosS - ry * sinS;
  const rotY = rx * sinS + ry * cosS;

  return {
    x: homeX + rotX + nx * arcOffset,
    y: homeY + rotY + ny * arcOffset,
    localScatter,
  };
}

export function evaluateAmbientParticlePosition(
  p: AmbientParticle,
  globalScatter: number,
  swirlAngle: number,
  ambientAlpha: number,
  timeSec: number,
  heroWidth: number,
  heroHeight: number,
  targetCx: number,
  targetCy: number,
  targetRadius: number,
  phaseTwist = 0.8,
  streakIntensity = 0.5,
  pointer?: PointerWakeInput | null,
): AmbientParticlePosition {
  const cur = evalCorePosition(
    p,
    globalScatter,
    swirlAngle,
    phaseTwist,
    timeSec,
    heroWidth,
    heroHeight,
    targetCx,
    targetCy,
    targetRadius,
  );

  const dtStep = 0.024;
  const prevScatter = clamp01(globalScatter - dtStep * (phaseTwist > 1 ? -1.4 : 1.4));
  const prev = evalCorePosition(
    p,
    prevScatter,
    swirlAngle * 0.97,
    phaseTwist,
    Math.max(0, timeSec - 0.02),
    heroWidth,
    heroHeight,
    targetCx,
    targetCy,
    targetRadius,
  );

  let x = cur.x;
  let y = cur.y;
  let vx = cur.x - prev.x;
  let vy = cur.y - prev.y;

  if (pointer && pointer.active && pointer.strength > 0.01 && cur.localScatter > 0.05) {
    const pdx = x - pointer.x;
    const pdy = y - pointer.y;
    const pDist = Math.hypot(pdx, pdy);
    const wakeRadius = Math.min(200, Math.max(120, Math.min(heroWidth, heroHeight) * 0.3));
    if (pDist > 0.5 && pDist < wakeRadius) {
      const influence = (1 - pDist / wakeRadius) ** 2 * pointer.strength * cur.localScatter;
      const push = 42 * influence;
      const swirl = 24 * influence * p.arcSign;
      const ux = pdx / pDist;
      const uy = pdy / pDist;
      x += ux * push - uy * swirl + pointer.vx * influence * 0.45;
      y += uy * push + ux * swirl + pointer.vy * influence * 0.45;
      vx += ux * push * 0.35 + pointer.vx * influence * 0.25;
      vy += uy * push * 0.35 + pointer.vy * influence * 0.25;
    }
  }

  const speed = Math.hypot(vx, vy);
  const isMobileScale = heroWidth < 640 ? 1.22 : 1;
  const streak =
    p.stratum === 'bokeh'
      ? 0
      : Math.min(26, speed * 0.65 * streakIntensity * Math.sin(Math.PI * cur.localScatter + 0.15));

  return {
    x,
    y,
    vx,
    vy,
    alpha: p.opacity * ambientAlpha,
    size: p.size * isMobileScale * (0.88 + 0.34 * cur.localScatter),
    streak,
  };
}

/**
 * Lightweight scatter-capable specimen renderer (450x450) tuned to sustain
 * crisp 40fps+ performance on desktop & mobile CPUs while remaining faithful
 * to the 0xB230 cerulean cloud.
 */
export function createFormationSpecimenRenderer(options: {
  seed?: number;
  dust?: number;
  filaments?: number;
} = {}) {
  const width = 450;
  const height = 450;
  const centerX = 225;
  const centerY = 225;
  const rand = createSeededRandom(options.seed ?? 0xf501d);

  function makeParticle(color: string): HTMLCanvasElement {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 20;
    const brush = sprite.getContext('2d')!;
    const glow = brush.createRadialGradient(10, 10, 0, 10, 10, 10);
    glow.addColorStop(0, color);
    glow.addColorStop(0.4, color);
    glow.addColorStop(1, `${color}00`);
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 20, 20);
    return sprite;
  }

  const sprites = ['#1972c5', '#258fe2', '#5faee7', '#9bcff2'].map(makeParticle);
  const tendrils = [
    { start: -2.85, length: 1.1, radius: 106, width: 12 },
    { start: -1.92, length: 1.55, radius: 131, width: 8 },
    { start: -0.37, length: 1.25, radius: 126, width: 12 },
    { start: 0.64, length: 1.46, radius: 143, width: 8 },
    { start: 2.03, length: 1.27, radius: 116, width: 12 },
    { start: 1.37, length: 1.84, radius: 64, width: 14 },
  ];

  function scatterDist(): number {
    return (rand() + rand() + rand() - 1.5) / 0.5;
  }

  // Optimized formation budget (~2,100 dust + ~1,900 filament grains) keeps 40fps+ smooth on mobile
  const dustCount = Math.round((options.dust ?? 5250) * 0.42);
  const dust = Array.from({ length: dustCount }, (_, index) => {
    const drifting = index >= dustCount * 0.77;
    return {
      angle: rand() * TAU,
      radius: drifting
        ? 109 + 44 * rand() ** 0.7 + 23 * scatterDist()
        : 134 * Math.sqrt(rand()) + 14 * scatterDist(),
      phase: rand() * TAU,
      size: 1.45 + rand() ** 1.5 * 2.8,
      opacity: (0.44 + 0.48 * rand()) * (drifting ? 0.6 : 0.96),
      sprite: sprites[1 + Math.floor(rand() * 3)],
      burstAngleOffset: (rand() - 0.5) * 2.8,
      burstRadiusExtra: 150 + rand() * 260,
      stagger: rand(),
    };
  });

  const filamentRatio = (options.filaments ?? 1) * 0.44;
  const filaments = tendrils.map((tendril, index) => ({
    ...tendril,
    particles: Array.from(
      { length: Math.round((index === 5 ? 660 : 810) * filamentRatio) },
      () => {
        const progress = rand();
        return {
          progress,
          lateral: scatterDist(),
          opacity: (0.48 + rand() * 0.48) * Math.sin(Math.PI * progress) ** 0.55,
          size: 1.5 + rand() ** 1.4 * 2.7,
          sprite: sprites[Math.floor(rand() * 3)],
          burstAngleOffset: (rand() - 0.5) * 2.9,
          burstRadiusExtra: 140 + rand() * 270,
          stagger: rand(),
        };
      },
    ),
  }));

  return function drawScatteredCloud(
    ctx: CanvasRenderingContext2D,
    seconds: number,
    texture: HTMLCanvasElement,
    scatterAmount: number,
    textureAlpha: number,
    swirlAngle: number,
    lockWave = 0,
  ): void {
    const drift = 0.21 * Math.sin(seconds * 0.43) + seconds * 0.075;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);

    if (scatterAmount > 0.06) {
      const auraR = 118 + scatterAmount * 92;
      const aura = ctx.createRadialGradient(centerX, centerY, 8, centerX, centerY, auraR);
      aura.addColorStop(0, `rgba(155, 207, 242, ${(0.22 * scatterAmount).toFixed(3)})`);
      aura.addColorStop(0.55, `rgba(95, 174, 231, ${(0.09 * scatterAmount).toFixed(3)})`);
      aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);
    }

    if (textureAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = textureAlpha;
      ctx.translate(centerX, centerY);
      ctx.rotate(drift * 0.78);
      const texScale = 0.92 + 0.08 * textureAlpha;
      ctx.scale(texScale, texScale);
      ctx.drawImage(texture, -texture.width / 2, -texture.height / 2);
      ctx.restore();
    }

    const mistAlpha = Math.max(0.18, 1 - scatterAmount * 0.8);
    for (let wisp = 0; wisp < 3; wisp++) {
      const angle = wisp * 2.2 + drift + swirlAngle * 0.55;
      const wispR = 72 + scatterAmount * 95;
      const x = centerX + wispR * Math.cos(angle);
      const y = centerY + (68 + scatterAmount * 95) * Math.sin(angle);
      const mist = ctx.createRadialGradient(x, y, 0, x, y, 91);
      mist.addColorStop(0, '#81bdeb27');
      mist.addColorStop(0.48, '#aad4f318');
      mist.addColorStop(1, '#a1caf000');
      ctx.globalAlpha = mistAlpha;
      ctx.fillStyle = mist;
      ctx.fillRect(x - 91, y - 91, 182, 182);
    }

    for (const grain of dust) {
      const s = computeParticleScatter(scatterAmount, grain.stagger);
      const baseAngle =
        grain.angle +
        drift +
        0.15 * Math.sin(grain.radius / 28 + seconds * 0.78 + grain.angle * 2);
      const wrinkle =
        1 +
        0.08 * Math.sin(3 * baseAngle + seconds * 0.54) +
        0.05 * Math.cos(5 * baseAngle - seconds * 0.39);
      const baseRadius = grain.radius * wrinkle + 3.6 * Math.sin(grain.phase + seconds * 1.12);
      const angle = baseAngle + s * grain.burstAngleOffset + swirlAngle * s;
      const radius = baseRadius + s * grain.burstRadiusExtra;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      if (x < -12 || x > width + 12 || y < -12 || y > height + 12) continue;
      ctx.globalAlpha = grain.opacity * (1 - 0.3 * s);
      const drawSize = grain.size * (1 + 0.38 * s);
      ctx.drawImage(grain.sprite, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
    }

    for (const [index, filament] of filaments.entries()) {
      const phase = index * 1.33 + seconds * 0.72;
      if (scatterAmount < 0.52 && (index === 1 || index === 3 || index === 5)) {
        const lineFactor = 1 - scatterAmount / 0.52;
        ctx.beginPath();
        for (let step = 0; step <= 26; step++) {
          const along = 0.11 + (0.76 * step) / 26;
          const angle = filament.start + along * filament.length + drift;
          const bend =
            9 * Math.sin(along * 6.5 + phase) + 4 * Math.cos(along * 15 + phase * 0.61);
          const x = centerX + (filament.radius + bend) * Math.cos(angle);
          const y = centerY + (filament.radius + bend) * Math.sin(angle);
          ctx.lineTo(x, y);
        }
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.13 * lineFactor;
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#5ba8e5';
        ctx.stroke();
        ctx.globalAlpha = 0.14 * lineFactor;
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#2485d7';
        ctx.stroke();
      }

      for (const grain of filament.particles) {
        const s = computeParticleScatter(scatterAmount, grain.stagger);
        const along = grain.progress;
        const baseAngle =
          filament.start + along * filament.length + drift + 0.07 * grain.lateral;
        const w = filament.width * (0.4 + 0.6 * Math.sin(Math.PI * along));
        const ripple =
          9 * Math.sin(along * 6.5 + phase) + 4 * Math.cos(along * 15 + phase * 0.61);
        const baseRadius = filament.radius + ripple + grain.lateral * w;
        const angle = baseAngle + s * grain.burstAngleOffset + swirlAngle * s;
        const radius = baseRadius + s * grain.burstRadiusExtra;
        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);
        if (x < -12 || x > width + 12 || y < -12 || y > height + 12) continue;
        ctx.globalAlpha = grain.opacity * (1 - 0.28 * s);
        const drawSize = grain.size * (1 + 0.4 * s);
        ctx.drawImage(grain.sprite, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
      }
    }

    if (lockWave > 0.02 && lockWave < 0.99) {
      const waveAlpha = Math.sin(Math.PI * lockWave) * 0.36;
      const ringR = 165 - lockWave * 28;
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, ringR, 0, TAU);
      ctx.strokeStyle = '#1980DA';
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = waveAlpha;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(centerX, centerY, ringR * 0.78, 0, TAU);
      ctx.strokeStyle = '#5FAEE7';
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = waveAlpha * 0.75;
      ctx.stroke();
      ctx.restore();
    }

    ctx.globalAlpha = 1;
  };
}
