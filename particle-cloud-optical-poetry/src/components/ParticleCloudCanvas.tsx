import React, { useEffect, useRef } from 'react';
import { getAuthenticCloudApi } from '../engine/cloudBridge';
import {
  FORMATION_DURATION_MS,
  computeFormationState,
  createFormationSpecimenRenderer,
} from '../engine/heroFormation';

export interface ParticleCloudCanvasProps {
  word?: number;
  text?: string;
  style?: 'auto' | 'classic' | 'shell';
  tint?: string;
  background?: string;
  contrast?: number;
  particles?: number;
  shellFraction?: number;
  dust?: number;
  filaments?: number;
  rotation?: number;
  fold?: number;
  motion?: number;
  seed?: number;
  zoom?: number;
  frameMs?: number;
  packetMs?: number;
  blendMs?: number;
  repair?: boolean;
  frozen?: boolean;
  fixedTimeSec?: number;
  genesisReveal?: boolean;
  formationTrigger?: number;
  formationEpochRef?: React.RefObject<number>;
  className?: string;
  ariaLabel: string;
  testId?: string;
  onPacketChange?: (info: { word: number; packetIndex: number; totalPackets: number; blend: number }) => void;
}

export const ParticleCloudCanvas: React.FC<ParticleCloudCanvasProps> = ({
  word = 0xb230,
  text,
  style = 'auto',
  tint = '#1980da',
  background = '#ffffff',
  contrast = 1,
  particles = 24000,
  shellFraction = 0.68,
  dust = 5250,
  filaments = 1,
  rotation = 0.105,
  fold = 1,
  motion = 1,
  seed = 0xf501d,
  zoom = 1,
  packetMs = 240,
  blendMs = 72,
  repair = false,
  frozen = false,
  fixedTimeSec,
  genesisReveal = false,
  formationTrigger = 1,
  formationEpochRef,
  className = '',
  ariaLabel,
  testId,
  onPacketChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const packetCbRef = useRef(onPacketChange);
  packetCbRef.current = onPacketChange;

  const formationActiveRef = useRef(false);
  const formationStartTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!genesisReveal) {
      formationActiveRef.current = false;
      return;
    }
    const skipIntro =
      formationTrigger <= 1 &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';

    if (skipIntro || formationTrigger <= 0) {
      formationActiveRef.current = false;
      formationStartTsRef.current = null;
    } else {
      formationActiveRef.current = true;
      formationStartTsRef.current = formationEpochRef?.current ?? null;
    }
  }, [genesisReveal, formationTrigger, formationEpochRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const api = getAuthenticCloudApi();
    const isText = typeof text === 'string' && text.length > 0;
    const encodedWords = isText ? api.cloudMessage.encode(text, repair) : null;
    const words = encodedWords && encodedWords.length > 0 ? encodedWords : [word & 0xffff];
    const useClassic = style === 'classic' || (style === 'auto' && !isText);

    const isMobileViewport =
      typeof window !== 'undefined' && window.innerWidth < 768;
    const effectiveParticles =
      !useClassic && isMobileViewport && particles === 24000 && fixedTimeSec === undefined
        ? 12000
        : particles;

    const engineOpts = {
      seed,
      particles: effectiveParticles,
      shell_fraction: shellFraction,
      dust,
      filaments,
      rotation,
      fold,
    };

    const renderClassic = useClassic ? api.createClassicParticleEngine(engineOpts) : null;
    const renderFormation =
      genesisReveal && useClassic ? createFormationSpecimenRenderer(engineOpts) : null;
    const renderShell = useClassic ? null : api.createParticleEngine(undefined, engineOpts);

    const cache = new Map<number, HTMLCanvasElement>();
    const textures = words.map((w) => {
      let tex = cache.get(w);
      if (!tex) {
        tex = api.cloudCode.createTexture(w, words.length > 1);
        cache.set(w, tex);
      }
      return tex;
    });

    const recolor = api.cloudColorMap(tint, background, contrast);
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let isVisible = false;
    const startTs = performance.now();
    let lastReportedIndex = -1;

    const drawFrame = (elapsedMs: number, nowTs?: number) => {
      const tMs = Math.max(0, fixedTimeSec !== undefined ? fixedTimeSec * 1000 : elapsedMs);
      const rawIdx = words.length > 1 ? Math.floor(tMs / packetMs) : 0;
      const index = ((rawIdx % words.length) + words.length) % words.length;
      const phase = tMs % packetMs;
      const blend = words.length > 1 ? api.cloudMessage.blendAt(phase, blendMs) : 1;

      if (packetCbRef.current && index !== lastReportedIndex) {
        lastReportedIndex = index;
        packetCbRef.current({
          word: words[index],
          packetIndex: index,
          totalPackets: words.length,
          blend,
        });
      }

      ctx.resetTransform();
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 450, 450);
      ctx.translate(225, 225);
      ctx.scale(zoom, zoom);
      ctx.translate(-225, -225);

      const seconds = (tMs / 1000) * motion;
      let drewFormation = false;

      if (renderFormation && formationActiveRef.current && !prefersReducedMotion && nowTs !== undefined) {
        const sharedEpoch = formationEpochRef?.current;
        if (sharedEpoch && sharedEpoch > 0) {
          formationStartTsRef.current = sharedEpoch;
        } else if (formationStartTsRef.current === null) {
          formationStartTsRef.current = nowTs;
        }
        const fElapsed = Math.max(0, nowTs - formationStartTsRef.current);
        if (fElapsed >= FORMATION_DURATION_MS) {
          formationActiveRef.current = false;
        } else {
          const fState = computeFormationState(fElapsed, 'intro', false);
          renderFormation(
            ctx,
            seconds,
            textures[index],
            fState.scatterAmount,
            fState.textureAlpha,
            fState.swirlAngle,
            fState.lockWave,
          );
          drewFormation = true;
        }
      }

      if (!drewFormation) {
        if (renderClassic) {
          renderClassic(ctx, seconds, textures[index]);
        } else if (renderShell) {
          renderShell(
            ctx,
            seconds,
            textures[index],
            textures[(index + words.length - 1) % words.length],
            blend,
          );
        }
      }

      const usingDefaultClassicPalette =
        tint.toLowerCase() === '#1980da' &&
        background.toLowerCase() === '#ffffff' &&
        contrast === 1;

      if (recolor && !(drewFormation && usingDefaultClassicPalette)) {
        const img = ctx.getImageData(0, 0, 450, 450);
        recolor(img.data);
        ctx.putImageData(img, 0, 0);
      }
    };

    // Draw first frame synchronously so canvas is never blank on first paint
    drawFrame(0);

    if (frozen || prefersReducedMotion || fixedTimeSec !== undefined) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
      },
      { threshold: 0.15 },
    );
    observer.observe(canvas);

    let lastDraw = 0;
    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (!isVisible) return;
      const interval = formationActiveRef.current ? 28 : isMobileViewport ? 50 : 40;
      if (now - lastDraw < interval) return;
      lastDraw = now;
      drawFrame(Math.max(0, now - startTs), now);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [
    word,
    text,
    style,
    tint,
    background,
    contrast,
    particles,
    shellFraction,
    dust,
    filaments,
    rotation,
    fold,
    motion,
    seed,
    zoom,
    packetMs,
    blendMs,
    repair,
    frozen,
    fixedTimeSec,
    genesisReveal,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={450}
      height={450}
      role="img"
      aria-label={ariaLabel}
      data-testid={testId}
      className={`ltr-isolate block bg-white ${className}`}
    />
  );
};
