import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getAuthenticCloudApi } from '../engine/cloudBridge';
import { DipolePoint, encodeWordDetail, getDipolePositions } from '../engine/pureProtocol';
import { ParticleCloudCanvas } from './ParticleCloudCanvas';

type AnatomyMode = 'artwork' | 'structure' | 'pilots' | 'sampling' | 'encoded';

export const SceneAnatomy: React.FC = () => {
  const { t } = useLanguage();
  const [mode, setMode] = useState<AnatomyMode>('pilots');
  const [frozen, setFrozen] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<DipolePoint | null>(null);
  const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const dipoles = useMemo(() => getDipolePositions(), []);
  const encoded = useMemo(() => encodeWordDetail(0xb230), []);

  useEffect(() => {
    if (!selectedPoint && dipoles.length > 0) {
      setSelectedPoint(dipoles[0]);
    }
  }, [dipoles, selectedPoint]);

  useEffect(() => {
    if (mode !== 'structure') return;
    const canvas = textureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const api = getAuthenticCloudApi();
    const tex = api.cloudCode.createTexture(0xb230, false);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 450, 450);
    ctx.drawImage(tex, 45, 45);
  }, [mode]);

  const activePoint = selectedPoint ?? dipoles[0];
  const activeBit =
    activePoint && activePoint.bitIndex !== null ? encoded.bits[activePoint.bitIndex] : null;

  const modes: AnatomyMode[] = ['artwork', 'structure', 'pilots', 'sampling', 'encoded'];

  return (
    <section id="anatomy" className="border-b border-[var(--hairline)] bg-[var(--theme-inset)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-10 sm:py-14 lg:py-17">
        {/* Section Header */}
        <div className="max-w-3xl space-y-4">
          <h3 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[var(--theme-ink)] leading-[1.12]">
            {t.anatomy.title}
          </h3>
          <p className="text-base text-[var(--theme-body)] leading-relaxed">{t.anatomy.subtitle}</p>
        </div>

        {/* Viewing Mode Bar & Freeze Control */}
        <div className="mt-6 sm:mt-8 flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-y border-[var(--hairline)] py-3">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={t.anatomy.title}>
            {modes.map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(m)}
                  data-testid={`anatomy-mode-${m}`}
                  className={`rounded-full px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--theme-primary)] text-[#F8F8F4] shadow-xs'
                      : 'text-[var(--theme-body)] hover:text-[var(--theme-ink)] hover:bg-[var(--theme-highlight)]'
                  }`}
                >
                  {t.anatomy.modes[m]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setFrozen((f) => !f)}
            data-testid="anatomy-freeze-btn"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--theme-surface)] px-4 py-2 text-xs font-medium text-[var(--theme-ink)] hover:border-[#1980DA] hover:text-[var(--theme-accent)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {frozen ? (
              <>
                <Play size={14} aria-hidden="true" />
                <span>{t.anatomy.resume}</span>
              </>
            ) : (
              <>
                <Pause size={14} aria-hidden="true" />
                <span>{t.anatomy.freeze}</span>
              </>
            )}
          </button>
        </div>

        {/* Main Asymmetric Plate + Inspector */}
        <div className="mt-7 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Interactive Scientific Figure */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="relative w-full max-w-[540px] aspect-square rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-2.5 sm:p-5">
              <div className="relative w-full h-full overflow-hidden rounded-2xl">
                {mode === 'structure' ? (
                  <canvas
                    ref={textureCanvasRef}
                    width={450}
                    height={450}
                    aria-label={t.anatomy.modes.structure}
                    className="ltr-isolate block w-full h-full bg-white"
                  />
                ) : (
                  <ParticleCloudCanvas
                    word={0xb230}
                    style="shell"
                    frozen={frozen}
                    ariaLabel={t.anatomy.modes[mode]}
                    className={`w-full h-full transition-opacity duration-300 ${
                      mode === 'artwork' ? 'opacity-100' : 'opacity-45'
                    }`}
                  />
                )}

                {mode !== 'artwork' && mode !== 'structure' && (
                  <svg
                    viewBox="0 0 450 450"
                    className="ltr-isolate absolute inset-0 w-full h-full"
                    role="group"
                    aria-label={t.anatomy.inspectPrompt}
                  >
                    {/* 360px carrier boundary + radius 135 lattice circle */}
                    <rect
                      x="45"
                      y="45"
                      width="360"
                      height="360"
                      fill="none"
                      stroke="#A3A39E"
                      strokeWidth="0.75"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx="225"
                      cy="225"
                      r="135"
                      fill="none"
                      stroke="#A3A39E"
                      strokeWidth="0.75"
                    />

                    {dipoles.map((pt) => {
                      const isPilot = pt.role === 'pilot';
                      const bitVal = pt.bitIndex !== null ? encoded.bits[pt.bitIndex] : null;
                      const sign = isPilot ? pt.pilotSign : bitVal === 1 ? 1 : -1;
                      const cx = 225 + pt.x;
                      const cy = 225 + pt.y;
                      const isSelected = activePoint?.index === pt.index;

                      const dimmed =
                        (mode === 'pilots' && !isPilot) || (mode === 'encoded' && isPilot);

                      const strokeColor = isPilot ? '#171717' : '#1980DA';
                      const angleDeg = (Math.atan2(pt.dy, pt.dx) * 180) / Math.PI;

                      return (
                        <g
                          key={pt.index}
                          opacity={dimmed ? 0.16 : 1}
                          className="cursor-pointer"
                          onMouseEnter={() => setSelectedPoint(pt)}
                          onClick={() => setSelectedPoint(pt)}
                        >
                          {mode === 'sampling' && (
                            <>
                              <ellipse
                                cx={cx + pt.dx}
                                cy={cy + pt.dy}
                                rx={8}
                                ry={12.9}
                                transform={`rotate(${angleDeg} ${cx + pt.dx} ${cy + pt.dy})`}
                                fill={sign === 1 ? 'rgba(25,128,218,0.16)' : 'none'}
                                stroke={strokeColor}
                                strokeWidth={0.75}
                              />
                              <ellipse
                                cx={cx - pt.dx}
                                cy={cy - pt.dy}
                                rx={8}
                                ry={12.9}
                                transform={`rotate(${angleDeg} ${cx - pt.dx} ${cy - pt.dy})`}
                                fill={sign === -1 ? 'rgba(25,128,218,0.16)' : 'none'}
                                stroke={strokeColor}
                                strokeWidth={0.75}
                                strokeDasharray="2 2"
                              />
                            </>
                          )}

                          <line
                            x1={cx - pt.dx}
                            y1={cy - pt.dy}
                            x2={cx + pt.dx}
                            y2={cy + pt.dy}
                            stroke={strokeColor}
                            strokeWidth={isSelected ? 2 : 1.15}
                          />

                          <circle
                            cx={cx + sign * pt.dx}
                            cy={cy + sign * pt.dy}
                            r={isSelected ? 4.8 : isPilot ? 3.2 : 2.8}
                            fill={strokeColor}
                          />
                          <circle
                            cx={cx - sign * pt.dx}
                            cy={cy - sign * pt.dy}
                            r={2.2}
                            fill="#FFFFFF"
                            stroke={strokeColor}
                            strokeWidth="1"
                          />

                          {isSelected && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={15}
                              fill="none"
                              stroke="#1980DA"
                              strokeWidth="1.2"
                            />
                          )}
                          {/* Invisible larger hit target */}
                          <circle cx={cx} cy={cy} r={12} fill="transparent" />
                        </g>
                      );
                    })}
                  </svg>
                )}
              </div>
            </div>
            {mode !== 'artwork' && mode !== 'structure' && <p className="mt-3 text-sm text-[var(--theme-muted)] max-w-[540px] text-center">
              {t.anatomy.inspectPrompt}
            </p>}
          </div>

          {/* Right/End Editorial Annotation & Coordinate Inspector */}
          <div className="lg:col-span-5 space-y-5 sm:space-y-8">
            <div className="border-t border-[var(--hairline)] pt-5 space-y-3">
              <p className="text-sm sm:text-base text-[var(--theme-body)] leading-relaxed">
                {t.anatomy.modeDescriptions[mode]}
              </p>
            </div>

            {activePoint && (
              <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--theme-surface)] soft-surface p-4 sm:p-6 space-y-3.5 sm:space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
                  <span className="text-xs font-medium text-[var(--theme-muted)]">
                    {t.anatomy.inspector.index}
                  </span>
                  <span className="font-mono-tech text-sm font-medium text-[var(--theme-ink)]">
                    #{activePoint.index.toString().padStart(2, '0')} / 65
                  </span>
                </div>

                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[var(--theme-muted)]">{t.anatomy.inspector.role}</dt>
                    <dd className="font-medium text-[var(--theme-ink)]">
                      {activePoint.role === 'pilot'
                        ? t.anatomy.inspector.pilotRole
                        : `${t.anatomy.inspector.dataRole} #${activePoint.bitIndex}`}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[var(--theme-muted)]">{t.anatomy.inspector.coordinates}</dt>
                    <dd className="font-mono-tech text-[var(--theme-ink)]">
                      ({activePoint.x.toFixed(2)}, {activePoint.y.toFixed(2)})
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[var(--theme-muted)]">{t.anatomy.inspector.offset}</dt>
                    <dd className="font-mono-tech text-[var(--theme-ink)]">
                      ({activePoint.dx.toFixed(2)}, {activePoint.dy.toFixed(2)})
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[var(--theme-muted)]">
                      {activePoint.role === 'pilot'
                        ? t.anatomy.inspector.polarity
                        : t.anatomy.inspector.bitValue}
                    </dt>
                    <dd className="font-mono-tech font-medium text-[var(--theme-accent)]">
                      {activePoint.role === 'pilot'
                        ? activePoint.pilotSign > 0
                          ? '+1'
                          : '−1'
                        : `${activeBit}`}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

          </div>
        </div>
      </div>
    </section>
  );
};
