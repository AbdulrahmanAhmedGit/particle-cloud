import React, { useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, ArrowDown, ArrowUpLeft, ArrowUpRight, Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ExhibitionIndex } from './ExhibitionIndex';
import { ProjectOverview } from './ProjectOverview';
import { ParticleCloudCanvas } from './ParticleCloudCanvas';
import { HeroDispersionCanvas } from './HeroDispersionCanvas';
import { PointerWakeInput } from '../engine/heroFormation';
import { encodeWordDetail, getDipolePositions } from '../engine/pureProtocol';

export const SceneArrival: React.FC = () => {
  const { t, dir } = useLanguage();
  const [showOverlay, setShowOverlay] = useState(false);
  const [formationTrigger, setFormationTrigger] = useState(1);
  const [isAnimatingFormation, setIsAnimatingFormation] = useState(true);
  const heroContainerRef = useRef<HTMLDivElement | null>(null);
  const specimenFrameRef = useRef<HTMLDivElement | null>(null);
  const formationEpochRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : 0,
  );
  const pointerRef = useRef<PointerWakeInput | null>(null);
  const [lensPos, setLensPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 225,
    y: 225,
    active: false,
  });

  const handleReplayFormation = () => {
    formationEpochRef.current = performance.now();
    setIsAnimatingFormation(true);
    setFormationTrigger((n) => n + 1);
  };

  const handleHeroPointerUpdate = (e: React.PointerEvent<HTMLDivElement>) => {
    const heroEl = heroContainerRef.current;
    if (!heroEl) return;
    const rect = heroEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const prev = pointerRef.current;
    const vx = prev && prev.active ? x - prev.x : 0;
    const vy = prev && prev.active ? y - prev.y : 0;
    pointerRef.current = {
      active: true,
      x,
      y,
      vx: Math.max(-24, Math.min(24, vx)),
      vy: Math.max(-24, Math.min(24, vy)),
      strength: e.type === 'pointerdown' ? 1 : 0.85,
    };
  };

  const handleHeroPointerLeave = () => {
    if (pointerRef.current) {
      pointerRef.current.active = false;
    }
  };

  const dipoles = useMemo(() => getDipolePositions(), []);
  const encoded = useMemo(() => encodeWordDetail(0xb230), []);

  const handleLensMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 450;
    const y = ((e.clientY - rect.top) / rect.height) * 450;
    setLensPos({ x, y, active: true });
  };

  return (
    <>
      <section id="arrival" className="arrival-scene">
      {/* Scene 00 — The Arrival */}
      <div
        ref={heroContainerRef}
        onPointerMove={handleHeroPointerUpdate}
        onPointerDown={handleHeroPointerUpdate}
        onPointerLeave={handleHeroPointerLeave}
        className="arrival-field"
      >
        <HeroDispersionCanvas
          heroRef={heroContainerRef}
          specimenFrameRef={specimenFrameRef}
          pointerRef={pointerRef}
          formationEpochRef={formationEpochRef}
          triggerCount={formationTrigger}
          onSettled={() => setIsAnimatingFormation(false)}
        />
        <div className="arrival-layout">
          <div className="arrival-spread">
          {/* Editorial Typography Column */}
          <div className="arrival-copy">
            <h1 className="font-display editorial-reveal">
              <span className="block">{t.arrival.headlineLine1}</span>
              <span className="block text-[var(--theme-accent)] italic rtl:not-italic mt-1">
                {t.arrival.headlineLine2}
              </span>
            </h1>

            <p className="max-w-[58ch] text-[15px] sm:text-lg text-[var(--theme-body)] leading-relaxed">
              {t.arrival.lead}
            </p>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5 pt-1">
              <a
                href="#overview"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[var(--theme-primary)] text-[#F8F8F4] px-3.5 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-medium hover:bg-[var(--theme-action)] transition-all duration-200 whitespace-nowrap shadow-xs"
              >
                <span>{t.arrival.exploreCta}</span>
                <ArrowDown size={14} aria-hidden="true" />
              </a>
              <a
                href="#playground"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--theme-surface)] text-[var(--theme-ink)] px-3.5 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-medium hover:border-[#1980DA] hover:text-[var(--theme-accent)] transition-all duration-200 whitespace-nowrap"
              >
                <span>{t.arrival.playgroundCta}</span>
                {dir === 'rtl' ? (
                  <ArrowUpLeft size={14} aria-hidden="true" />
                ) : (
                  <ArrowUpRight size={14} aria-hidden="true" />
                )}
              </a>
            </div>

          </div>

          {/* Dominant Optical Specimen Stage */}
          <div className="arrival-display">
            <figure className="arrival-specimen">
              <div
                className={`relative rounded-[22px] bg-[var(--theme-surface)] border p-3 sm:p-4 transition-all duration-700 ease-out ${
                  isAnimatingFormation
                    ? 'border-[#1980DA]/25 scale-[0.988]'
                    : 'border-[var(--hairline)] scale-100'
                }`}
              >
                <div
                  ref={specimenFrameRef}
                  className="relative aspect-square w-full overflow-hidden rounded-2xl bg-white"
                >
                  <ParticleCloudCanvas
                    word={0xb230}
                    style="classic"
                    ariaLabel={`${t.arrival.specimenCaption} (${encoded.hex})`}
                    testId="hero-particle-canvas"
                    className="w-full h-full"
                    genesisReveal
                    formationTrigger={formationTrigger}
                    formationEpochRef={formationEpochRef}
                  />

                  {showOverlay && (
                    <svg
                      viewBox="0 0 450 450"
                      className="ltr-isolate pointer-events-none absolute inset-0 w-full h-full"
                      aria-hidden="true"
                    >
                      <circle
                        cx="225"
                        cy="225"
                        r="153"
                        fill="none"
                        stroke="#1980DA"
                        strokeWidth="0.9"
                        strokeDasharray="3 3"
                        opacity="0.65"
                      />
                      {dipoles.map((pt) => {
                        const isPilot = pt.role === 'pilot';
                        const bitVal = pt.bitIndex !== null ? encoded.bits[pt.bitIndex] : null;
                        const sign = isPilot ? pt.pilotSign : bitVal === 1 ? 1 : -1;
                        const cx = 225 + pt.x;
                        const cy = 225 + pt.y;
                        const activeX = cx + sign * pt.dx;
                        const activeY = cy + sign * pt.dy;
                        return (
                          <g key={pt.index}>
                            <line
                              x1={cx - pt.dx}
                              y1={cy - pt.dy}
                              x2={cx + pt.dx}
                              y2={cy + pt.dy}
                              stroke={isPilot ? '#171717' : '#1980DA'}
                              strokeWidth={isPilot ? 1.15 : 0.9}
                              opacity={isPilot ? 0.8 : 0.68}
                            />
                            <circle
                              cx={activeX}
                              cy={activeY}
                              r={isPilot ? 3.2 : 2.6}
                              fill={isPilot ? '#171717' : '#1980DA'}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </div>

                <div className="mt-2 pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center gap-x-4 gap-y-2">
                  {showOverlay && (
                    <span className="me-auto text-xs text-[var(--theme-muted)]">
                      {t.arrival.specimenWordLabel} <bdi className="font-mono-tech text-[var(--theme-accent)]">{encoded.hex}</bdi>
                    </span>
                  )}
                  <div className="ms-auto flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleReplayFormation}
                      disabled={isAnimatingFormation}
                      data-testid="hero-replay-formation"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--theme-inset)] px-3 py-1.5 text-xs font-medium text-[var(--theme-body)] hover:border-[#1980DA] hover:text-[var(--theme-accent)] disabled:opacity-55 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles
                        size={13}
                        aria-hidden="true"
                        className={isAnimatingFormation ? 'text-[var(--theme-accent)] animate-pulse' : ''}
                      />
                      <span>{t.arrival.replayFormation}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowOverlay((v) => !v)}
                      data-testid="hero-reveal-structure"
                      aria-pressed={showOverlay}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {showOverlay ? (
                        <>
                          <EyeOff size={14} aria-hidden="true" />
                          <span>{t.arrival.revealToggleHide}</span>
                        </>
                      ) : (
                        <>
                          <Eye size={14} aria-hidden="true" />
                          <span>{t.arrival.revealToggleShow}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </figure>

          </div>
          </div>
        </div>
      </div>

      </section>

      <ProjectOverview />
      <ExhibitionIndex />

      <section className="lens-scene">
        <div className="lens-layout">
          <div className="lens-copy space-y-4">
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[var(--theme-ink)] leading-[1.15]">
              {t.secret.title}
            </h2>
            <p className="text-sm sm:text-base text-[var(--theme-body)] leading-relaxed">{t.secret.body1}</p>

          </div>

          <div className="lens-display">
            <div className="w-full max-w-[400px]">
              <div
                onPointerMove={handleLensMove}
                onPointerLeave={() => setLensPos((p) => ({ ...p, active: false }))}
                onClick={handleLensMove}
                className="relative aspect-square w-full rounded-3xl bg-white border border-[var(--hairline)] soft-surface overflow-hidden cursor-crosshair select-none"
                data-testid="secret-lens-stage"
              >
                <ParticleCloudCanvas
                  word={0xb230}
                  style="shell"
                  ariaLabel={t.secret.lensInstruction}
                  className="w-full h-full"
                />

                {/* Magnified Optical Lens Aperture */}
                <svg
                  viewBox="0 0 450 450"
                  className="ltr-isolate pointer-events-none absolute inset-0 w-full h-full"
                  aria-hidden="true"
                >
                  <defs>
                    <clipPath id="optical-lens-clip">
                      <circle cx={lensPos.x} cy={lensPos.y} r={lensPos.active ? 86 : 64} />
                    </clipPath>
                  </defs>

                  <g clipPath="url(#optical-lens-clip)">
                    <rect x="0" y="0" width="450" height="450" fill="rgba(255,255,255,0.9)" />
                    <circle
                      cx="225"
                      cy="225"
                      r="135"
                      fill="none"
                      stroke="#A3A39E"
                      strokeWidth="0.75"
                      strokeDasharray="4 4"
                    />
                    {dipoles.map((pt) => {
                      const isPilot = pt.role === 'pilot';
                      const bitVal = pt.bitIndex !== null ? encoded.bits[pt.bitIndex] : null;
                      const sign = isPilot ? pt.pilotSign : bitVal === 1 ? 1 : -1;
                      const cx = 225 + pt.x;
                      const cy = 225 + pt.y;
                      return (
                        <g key={pt.index}>
                          <line
                            x1={cx - pt.dx}
                            y1={cy - pt.dy}
                            x2={cx + pt.dx}
                            y2={cy + pt.dy}
                            stroke={isPilot ? '#171717' : '#1980DA'}
                            strokeWidth="1.4"
                          />
                          <circle
                            cx={cx - sign * pt.dx}
                            cy={cy - sign * pt.dy}
                            r="2.4"
                            fill="none"
                            stroke={isPilot ? '#171717' : '#1980DA'}
                            strokeWidth="0.9"
                          />
                          <circle
                            cx={cx + sign * pt.dx}
                            cy={cy + sign * pt.dy}
                            r="3.4"
                            fill={isPilot ? '#171717' : '#1980DA'}
                          />
                        </g>
                      );
                    })}
                  </g>

                  <circle
                    cx={lensPos.x}
                    cy={lensPos.y}
                    r={lensPos.active ? 86 : 64}
                    fill="none"
                    stroke="#1980DA"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
