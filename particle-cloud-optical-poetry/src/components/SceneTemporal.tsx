import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { describePacketSchedule, utf8ByteLength } from '../engine/pureProtocol';
import { ParticleCloudCanvas } from './ParticleCloudCanvas';

export const SceneTemporal: React.FC = () => {
  const { t, locale } = useLanguage();
  const [message, setMessage] = useState<string>(locale === 'ar' ? 'نور · Light' : 'Optical');
  const [repair, setRepair] = useState<boolean>(true);
  const [playing, setPlaying] = useState<boolean>(false);
  const [frameIndex, setFrameIndex] = useState<number>(0);

  const schedule = useMemo(() => describePacketSchedule(message, repair, 240, 80), [message, repair]);
  const bytesCount = useMemo(() => utf8ByteLength(message), [message]);

  useEffect(() => {
    if (!schedule) return;
    if (frameIndex >= schedule.totalFrames) {
      setFrameIndex(0);
    }
  }, [schedule, frameIndex]);

  useEffect(() => {
    if (!playing || !schedule) return;
    const id = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % schedule.totalFrames);
    }, 80);
    return () => window.clearInterval(id);
  }, [playing, schedule]);

  const activeTimeMs = (frameIndex + 0.5) * 80;
  const activePacketIdx = schedule
    ? Math.floor(activeTimeMs / 240) % schedule.packets.length
    : 0;
  const activePacket = schedule?.packets[activePacketIdx] ?? null;
  const phaseMs = activeTimeMs % 240;
  const blendRaw = Math.min(1, phaseMs / 72);
  const blendValue = blendRaw * blendRaw * (3 - 2 * blendRaw);

  return (
    <section id="temporal" className="border-b border-[var(--hairline)] bg-[var(--theme-inset)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-10 sm:py-14 lg:py-17 space-y-7 sm:space-y-10">
        <div className="max-w-3xl space-y-4">
          <h3 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[var(--theme-ink)] leading-[1.12]">
            {t.temporal.title}
          </h3>
          <p className="text-base text-[var(--theme-body)] leading-relaxed">{t.temporal.subtitle}</p>
        </div>

        {/* Message & Repair Controls */}
        <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-6 border-y border-[var(--hairline)] py-4 sm:py-5">
          <div className="flex-1 min-w-0 w-full sm:w-auto max-w-md space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--theme-muted)]">
              <label htmlFor="temporal-msg-input">{t.temporal.messageLabel}</label>
              <span className={`font-mono-tech ${bytesCount > 32 ? 'text-[var(--theme-danger)]' : ''}`}>
                {bytesCount} / 32 B
              </span>
            </div>
            <input
              id="temporal-msg-input"
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              dir="auto"
              className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--theme-surface)] px-4 py-2.5 text-sm text-[var(--theme-ink)] focus:border-[#1980DA] focus:outline-none transition-colors"
            />
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-[var(--theme-ink)] cursor-pointer py-2">
            <input
              type="checkbox"
              checked={repair}
              onChange={(e) => setRepair(e.target.checked)}
              className="w-4 h-4 accent-[#1980DA]"
            />
            <span>{t.temporal.repairToggle}</span>
          </label>
        </div>

        {/* Canvas + Scrubber Choreography */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[440px] rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-3 sm:p-4">
              <div className="aspect-square w-full bg-white overflow-hidden rounded-2xl">
                <ParticleCloudCanvas
                  text={schedule ? message : 'Optical'}
                  style="shell"
                  repair={repair}
                  fixedTimeSec={playing ? undefined : activeTimeMs / 1000}
                  ariaLabel={t.temporal.title}
                  className="w-full h-full"
                />
              </div>

              {/* Playback Transport */}
              <div className="mt-4 pt-3 border-t border-[var(--hairline)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      if (schedule) {
                        setFrameIndex((f) => (f - 1 + schedule.totalFrames) % schedule.totalFrames);
                      }
                    }}
                    aria-label={t.temporal.stepBack}
                    className="rounded-full p-2 border border-[var(--hairline)] hover:border-[#1980DA] text-[var(--theme-ink)] transition-colors cursor-pointer"
                  >
                    <SkipBack size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    aria-label={playing ? t.temporal.pause : t.temporal.play}
                    data-testid="temporal-play-btn"
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-medium hover:bg-[var(--theme-action)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
                    <span>{playing ? t.temporal.pause : t.temporal.play}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      if (schedule) {
                        setFrameIndex((f) => (f + 1) % schedule.totalFrames);
                      }
                    }}
                    aria-label={t.temporal.stepForward}
                    className="rounded-full p-2 border border-[var(--hairline)] hover:border-[#1980DA] text-[var(--theme-ink)] transition-colors cursor-pointer"
                  >
                    <SkipForward size={14} aria-hidden="true" />
                  </button>
                </div>

              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            {schedule ? (
              <>
                {/* Frame Scrubber Slider */}
                <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-4 sm:space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <span className="text-xs font-medium text-[var(--theme-muted)]">
                      {t.temporal.frameLabel} #{frameIndex + 1} · {t.temporal.loopLabel}:{' '}
                      <span className="font-mono-tech text-[var(--theme-ink)]">
                        {schedule.loopDurationSec.toFixed(2)} s
                      </span>
                    </span>
                    <bdi className="font-mono-tech text-sm text-[var(--theme-accent)]">{activePacket?.hex}</bdi>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={schedule.totalFrames - 1}
                    value={frameIndex}
                    onChange={(e) => {
                      setPlaying(false);
                      setFrameIndex(Number(e.target.value));
                    }}
                    aria-label={t.temporal.frameLabel}
                    className="instrument-slider w-full ltr-isolate"
                  />

                </div>

                {/* Indexed Packet Choreography Strip (LTR scientific order) */}
                <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-3.5 sm:space-y-4">
                  <div className="ltr-isolate flex flex-wrap gap-2">
                    {schedule.packets.map((pkt) => {
                      const isCurrent = pkt.packetIndex === activePacketIdx;
                      return (
                        <button
                          key={pkt.packetIndex}
                          type="button"
                          aria-pressed={isCurrent}
                          aria-label={`${pkt.label} · ${pkt.hex}`}
                          onClick={() => {
                            setPlaying(false);
                            setFrameIndex(pkt.packetIndex * schedule.framesPerPacket);
                          }}
                          className={`rounded-xl px-3 py-2 border text-left transition-all duration-150 cursor-pointer ${
                            isCurrent
                              ? 'border-[#1980DA] bg-[var(--theme-action)] text-white shadow-xs'
                              : pkt.kind === 'sync'
                                ? 'border-[#171717]/30 bg-[var(--theme-primary)] text-white'
                                : pkt.kind === 'parity'
                                  ? 'border-[#1980DA]/40 bg-[var(--theme-highlight)] text-[var(--theme-accent)]'
                                  : 'border-[var(--hairline)] bg-[var(--theme-inset)] text-[var(--theme-ink)] hover:border-[#1980DA]'
                          }`}
                        >
                          <div className="font-mono-tech text-[10px] opacity-80">{pkt.label}</div>
                        </button>
                      );
                    })}
                  </div>

                  <details className="editorial-detail">
                    <summary>{t.detail.packets}</summary>
                    <div className="space-y-2">
                    <div>{t.temporal.syncMarkerNote}</div>
                    <div>{t.temporal.dataWordNote}</div>
                    <div>{t.temporal.parityWordNote}</div>
                    <div>{t.temporal.numericContrastNote}</div>
                    <div>{t.temporal.blendLabel} <bdi>{(blendValue * 100).toFixed(0)}%</bdi></div>
                    <div>FNV-1a <bdi>0x{schedule.check16.toString(16).toUpperCase().padStart(4, '0')}</bdi></div>
                    </div>
                  </details>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-[#B91C1C]/40 bg-[var(--theme-surface)] p-5 text-sm text-[var(--theme-danger)]">
                {bytesCount === 0 ? t.playground.emptyPayloadError : t.playground.byteLimitExceeded}
              </div>
            )}

          </div>
        </div>
      </div>
    </section>
  );
};
