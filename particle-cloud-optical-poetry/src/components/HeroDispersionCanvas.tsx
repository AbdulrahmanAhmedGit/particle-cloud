import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FORMATION_DURATION_MS,
  FormationPhase,
  PointerWakeInput,
  TENDRIL_ANCHORS,
  computeFormationState,
  createAmbientDispersionParticles,
  evaluateAmbientParticlePosition,
} from '../engine/heroFormation';

interface HeroDispersionCanvasProps {
  heroRef: React.RefObject<HTMLDivElement | null>;
  specimenFrameRef: React.RefObject<HTMLDivElement | null>;
  pointerRef?: React.RefObject<PointerWakeInput | null>;
  formationEpochRef: React.RefObject<number>;
  triggerCount: number;
  onSettled?: () => void;
}

const SPRITE_COLORS = ['#0F5FA8', '#1980DA', '#258FE2', '#6CB9EE'] as const;
const STREAK_COLORS = ['#0F5FA8', '#1980DA', '#3296E6', '#6CB9EE'] as const;

export const HeroDispersionCanvas: React.FC<HeroDispersionCanvasProps> = ({
  heroRef,
  specimenFrameRef,
  pointerRef,
  formationEpochRef,
  triggerCount,
  onSettled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;

  const [phase, setPhase] = useState<FormationPhase>('dispersing');
  const allParticles = useMemo(() => createAmbientDispersionParticles(760, 0x51a77e12), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const heroEl = heroRef.current;
    const specimenEl = specimenFrameRef.current;
    if (!canvas || !heroEl || !specimenEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const skipIntro =
      triggerCount <= 1 &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';

    if (prefersReducedMotion || skipIntro || triggerCount <= 0) {
      setPhase('settled');
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      onSettledRef.current?.();
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const crispSprites = SPRITE_COLORS.map((color) => {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = 24;
      const b = sprite.getContext('2d')!;
      const glow = b.createRadialGradient(12, 12, 0, 12, 12, 12);
      glow.addColorStop(0, color);
      glow.addColorStop(0.48, color);
      glow.addColorStop(0.76, `${color}55`);
      glow.addColorStop(1, `${color}00`);
      b.fillStyle = glow;
      b.fillRect(0, 0, 24, 24);
      return sprite;
    });

    const bokehSprites = SPRITE_COLORS.map((color) => {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = 48;
      const b = sprite.getContext('2d')!;
      const glow = b.createRadialGradient(24, 24, 0, 24, 24, 24);
      glow.addColorStop(0, `${color}aa`);
      glow.addColorStop(0.5, `${color}44`);
      glow.addColorStop(1, `${color}00`);
      b.fillStyle = glow;
      b.fillRect(0, 0, 48, 48);
      return sprite;
    });

    setPhase('dispersing');
    let rafId = 0;
    if (!formationEpochRef.current) {
      formationEpochRef.current = performance.now();
    }
    let currentPhase: FormationPhase = 'dispersing';

    const syncCanvasSize = () => {
      const rect = heroEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      return { rect, dpr };
    };

    const ribbonStreams: Array<Array<{ x: number; y: number }>> = Array.from(
      { length: TENDRIL_ANCHORS.length },
      () => [],
    );

    let lastDraw = 0;
    const draw = (now: number) => {
      const elapsed = Math.max(0, now - formationEpochRef.current);
      const state = computeFormationState(elapsed, 'intro', false);

      if (elapsed >= FORMATION_DURATION_MS || state.phase === 'settled') {
        const { rect: heroRect, dpr } = syncCanvasSize();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, heroRect.width, heroRect.height);
        setPhase('settled');
        onSettledRef.current?.();
        return;
      }

      rafId = requestAnimationFrame(draw);
      const rectCheck = heroEl.getBoundingClientRect();
      const isMobile = rectCheck.width < 640;
      const interval = isMobile ? 24 : 20;
      if (now - lastDraw < interval) return;
      lastDraw = now;

      if (state.phase !== currentPhase) {
        currentPhase = state.phase;
        setPhase(state.phase);
      }

      const pointer = pointerRef?.current;
      if (pointer && pointer.active) {
        pointer.strength *= 0.94;
        pointer.vx *= 0.88;
        pointer.vy *= 0.88;
        if (pointer.strength < 0.02) {
          pointer.active = false;
        }
      }

      const { rect: heroRect, dpr } = syncCanvasSize();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, heroRect.width, heroRect.height);

      const specRect = specimenEl.getBoundingClientRect();
      const targetCx = specRect.left - heroRect.left + specRect.width / 2;
      const targetCy = specRect.top - heroRect.top + specRect.height / 2;
      const targetRadius = Math.min(specRect.width, specRect.height) * 0.34;
      const timeSec = elapsed / 1000;

      const activeCount = isMobile ? 460 : allParticles.length;

      if (state.scatterAmount > 0.04) {
        const haloR = targetRadius * (1.75 + state.scatterAmount * 1.45);
        const halo = ctx.createRadialGradient(targetCx, targetCy, targetRadius * 0.3, targetCx, targetCy, haloR);
        halo.addColorStop(0, `rgba(25, 128, 218, ${(0.095 * state.ambientAlpha).toFixed(3)})`);
        halo.addColorStop(0.55, `rgba(108, 185, 238, ${(0.045 * state.ambientAlpha).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(248, 248, 244, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, heroRect.width, heroRect.height);
      }

      for (const stream of ribbonStreams) {
        stream.length = 0;
      }

      ctx.lineCap = 'round';
      for (let i = 0; i < activeCount; i++) {
        const p = allParticles[i];
        const pos = evaluateAmbientParticlePosition(
          p,
          state.scatterAmount,
          state.swirlAngle,
          state.ambientAlpha,
          timeSec,
          heroRect.width,
          heroRect.height,
          targetCx,
          targetCy,
          targetRadius,
          state.phaseTwist,
          state.streakIntensity,
          pointer,
        );
        if (pos.alpha <= 0.012) continue;

        if (p.stratum === 'filament' && (i % 3 === 0)) {
          ribbonStreams[p.tendrilIndex]?.push({ x: pos.x, y: pos.y });
        }

        if (p.stratum === 'bokeh') {
          ctx.globalAlpha = pos.alpha;
          ctx.drawImage(
            bokehSprites[p.colorIndex],
            pos.x - pos.size / 2,
            pos.y - pos.size / 2,
            pos.size,
            pos.size,
          );
          continue;
        }

        if (pos.streak > 1.8) {
          const vMag = Math.hypot(pos.vx, pos.vy) || 1;
          const ux = pos.vx / vMag;
          const uy = pos.vy / vMag;
          const tailLen = pos.streak;
          ctx.globalAlpha = pos.alpha * 0.42;
          ctx.strokeStyle = STREAK_COLORS[p.colorIndex];
          ctx.lineWidth = Math.max(1.0, pos.size * 0.36);
          ctx.beginPath();
          ctx.moveTo(pos.x - ux * tailLen, pos.y - uy * tailLen);
          ctx.lineTo(pos.x, pos.y);
          ctx.stroke();
        }

        ctx.globalAlpha = Math.min(1, pos.alpha * 0.98);
        ctx.drawImage(
          crispSprites[p.colorIndex],
          pos.x - pos.size / 2,
          pos.y - pos.size / 2,
          pos.size,
          pos.size,
        );
      }

      // Flowing calligraphic tendril curves uniting the 6 filament arms across the hero
      if (state.ribbonAlpha > 0.04 && state.scatterAmount > 0.08) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const pts of ribbonStreams) {
          if (pts.length < 3) continue;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let j = 1; j < pts.length - 1; j++) {
            const mx = (pts[j].x + pts[j + 1].x) * 0.5;
            const my = (pts[j].y + pts[j + 1].y) * 0.5;
            ctx.quadraticCurveTo(pts[j].x, pts[j].y, mx, my);
          }
          const lastPt = pts[pts.length - 1];
          ctx.lineTo(lastPt.x, lastPt.y);

          ctx.strokeStyle = '#5FAEE7';
          ctx.lineWidth = isMobile ? 2.4 : 2.0;
          ctx.globalAlpha = 0.14 * state.ribbonAlpha * state.ambientAlpha;
          ctx.stroke();
        }
      }

      if (state.lockWave > 0.02 && state.lockWave < 0.99) {
        const waveEnvelope = Math.sin(Math.PI * state.lockWave);
        const outerR = targetRadius * (1.05 + state.lockWave * 0.72);
        const innerR = targetRadius * (0.9 + state.lockWave * 0.42);
        ctx.strokeStyle = '#1980DA';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = waveEnvelope * 0.28;
        ctx.beginPath();
        ctx.arc(targetCx, targetCy, outerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#6CB9EE';
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = waveEnvelope * 0.22;
        ctx.beginPath();
        ctx.arc(targetCx, targetCy, innerR, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [allParticles, formationEpochRef, heroRef, pointerRef, specimenFrameRef, triggerCount]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="hero-dispersion-canvas"
      data-phase={phase}
      className={`pointer-events-none absolute inset-0 w-full h-full z-20 transition-opacity duration-300 ${
        phase === 'settled' ? 'opacity-0' : 'opacity-100'
      }`}
    />
  );
};
