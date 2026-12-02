import React, { useMemo, useState } from 'react';
import { Shuffle, RotateCcw } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { decodeWordWithFlips, encodeWordDetail, formatCode } from '../engine/pureProtocol';

export const SceneContrastBCH: React.FC = () => {
  const { t } = useLanguage();
  const [wordValue, setWordValue] = useState<number>(0xb230);
  const [hexInput, setHexInput] = useState<string>('B230');
  const [flippedIndices, setFlippedIndices] = useState<number[]>([29]);
  const [demoBit, setDemoBit] = useState<0 | 1>(1);
  const [channelTint, setChannelTint] = useState<string>('#edabcf');

  const encoded = useMemo(() => encodeWordDetail(wordValue), [wordValue]);

  const corruptedWord = useMemo(() => {
    let w = encoded.codeword42;
    for (const msbIdx of flippedIndices) {
      const bitPos = 41 - msbIdx;
      w ^= 1n << BigInt(bitPos);
    }
    return w;
  }, [encoded.codeword42, flippedIndices]);

  const decodeResult = useMemo(() => decodeWordWithFlips(corruptedWord), [corruptedWord]);

  const handleHexChange = (raw: string) => {
    const clean = raw.replace(/[^0-9a-fA-F]/g, '').slice(0, 4).toUpperCase();
    setHexInput(clean);
    if (clean.length > 0) {
      setWordValue(Number.parseInt(clean, 16));
    }
  };

  const togglePayloadBit = (bitIndexFromMsb: number) => {
    const mask = 1 << (15 - bitIndexFromMsb);
    const next = wordValue ^ mask;
    setWordValue(next);
    setHexInput(next.toString(16).toUpperCase().padStart(4, '0'));
  };

  const toggleCorruptBit = (msbIdx: number) => {
    setFlippedIndices((prev) =>
      prev.includes(msbIdx) ? prev.filter((x) => x !== msbIdx) : [...prev, msbIdx],
    );
  };

  const flipRandomBit = () => {
    const candidates = Array.from({ length: 42 }, (_, i) => i).filter(
      (i) => !flippedIndices.includes(i),
    );
    if (candidates.length === 0) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    setFlippedIndices((prev) => [...prev, pick]);
  };

  // Compute real channel contrast values for chosen pigment against #FFFFFF paper
  const channelMetrics = useMemo(() => {
    const r = Number.parseInt(channelTint.slice(1, 3), 16);
    const g = Number.parseInt(channelTint.slice(3, 5), 16);
    const b = Number.parseInt(channelTint.slice(5, 7), 16);
    const iyInk = (54 * r + 183 * g + 19 * b) >>> 8;
    const icInk = 255 - (Math.max(r, g, b) - Math.min(r, g, b));
    const ibInk = 255 - Math.round(Math.max(0, b - r) * 0.5);
    return {
      iyDelta: 255 - iyInk,
      icDelta: 255 - icInk,
      ibDelta: 255 - ibInk,
    };
  }, [channelTint]);

  return (
    <section id="contrast" className="border-b border-[var(--hairline)] bg-[var(--theme-inset)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-10 sm:py-14 lg:py-17 space-y-8 sm:space-y-12">
        <div className="max-w-3xl space-y-4">
          <h3 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[var(--theme-ink)] leading-[1.12]">
            {t.contrast.title}
          </h3>
          <p className="text-base text-[var(--theme-body)] leading-relaxed">{t.contrast.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Left: Magnified Dipole Pair + Color Channels */}
          <div className="lg:col-span-5 space-y-5 sm:space-y-8">
            <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-4 sm:space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h4 className="font-display text-xl font-medium text-[var(--theme-ink)]">
                  {t.contrast.dipoleTitle}
                </h4>
                <div className="flex items-center gap-1 rounded-full border border-[var(--hairline)] p-1 bg-[var(--theme-inset)]">
                  <button
                    type="button"
                    onClick={() => setDemoBit(0)}
                    aria-pressed={demoBit === 0}
                    data-testid="dipole-bit-0"
                    className={`rounded-full px-3.5 py-1 text-xs font-mono-tech transition-all duration-200 cursor-pointer ${
                      demoBit === 0 ? 'bg-[var(--theme-primary)] text-white' : 'text-[var(--theme-muted)]'
                    }`}
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoBit(1)}
                    aria-pressed={demoBit === 1}
                    data-testid="dipole-bit-1"
                    className={`rounded-full px-3.5 py-1 text-xs font-mono-tech transition-all duration-200 cursor-pointer ${
                      demoBit === 1 ? 'bg-[var(--theme-action)] text-white' : 'text-[var(--theme-muted)]'
                    }`}
                  >
                    1
                  </button>
                </div>
              </div>

              {/* Interactive SVG Dipole Cross-Section */}
              <svg
                viewBox="0 0 360 180"
                className="ltr-isolate w-full rounded-2xl border border-[var(--hairline)] bg-white"
                role="img"
                aria-label={demoBit === 1 ? t.contrast.dipoleBit1 : t.contrast.dipoleBit0}
              >
                <defs>
                  <radialGradient id="dipolePigmentGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#1980DA" stopOpacity="0.72" />
                    <stop offset="50%" stopColor="#1980DA" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#1980DA" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Grid axis */}
                <line x1="20" y1="90" x2="340" y2="90" stroke="#E5E5E0" strokeWidth="1" />
                <line x1="180" y1="20" x2="180" y2="160" stroke="#E5E5E0" strokeWidth="1" />

                {/* -dx, -dy region */}
                <ellipse
                  cx="116"
                  cy="90"
                  rx="24"
                  ry="38"
                  fill={demoBit === 0 ? 'url(#dipolePigmentGrad)' : 'rgba(25,128,218,0.06)'}
                  stroke="#5B5B56"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />

                {/* +dx, +dy region */}
                <ellipse
                  cx="244"
                  cy="90"
                  rx="24"
                  ry="38"
                  fill={demoBit === 1 ? 'url(#dipolePigmentGrad)' : 'rgba(25,128,218,0.06)'}
                  stroke="#1980DA"
                  strokeDasharray={demoBit === 1 ? undefined : '3 3'}
                  strokeWidth="1"
                />

                {/* Center vector */}
                <circle cx="180" cy="90" r="3" fill="#171717" />
                <line x1="116" y1="90" x2="244" y2="90" stroke="#171717" strokeWidth="1.2" />

              </svg>

              <p className="text-xs text-[var(--theme-muted)] leading-relaxed">
                {demoBit === 1 ? t.contrast.dipoleBit1 : t.contrast.dipoleBit0}.
              </p>
              <details className="editorial-detail">
                <summary>{t.detail.method}</summary>
                <p>{t.contrast.formulaCaption}</p>
              </details>
            </div>

            {/* Color Contrast Channel Comparison */}
            <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-3.5 sm:space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-display text-xl font-medium text-[var(--theme-ink)]">
                  {t.contrast.channelsTitle}
                </h4>
                <div className="flex items-center gap-2">
                  {['#1980da', '#087a51', '#913fc0', '#edabcf'].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setChannelTint(hex)}
                      aria-label={hex}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform duration-200 ${
                        channelTint === hex ? 'border-[#171717] scale-115 shadow-xs' : 'border-black/15'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>


              <div className="space-y-3 pt-2">
                {[
                  { label: t.contrast.channelNames.luma, val: channelMetrics.iyDelta },
                  { label: t.contrast.channelNames.chroma, val: channelMetrics.icDelta },
                  { label: t.contrast.channelNames.blue, val: channelMetrics.ibDelta },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[var(--theme-body)]">{row.label}</span>
                      <span className="font-mono-tech text-[var(--theme-ink)]">Δ {row.val} / 255</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[var(--theme-inset)] overflow-hidden ltr-isolate">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, (row.val / 255) * 100)}%`,
                          backgroundColor: channelTint,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live 42-bit BCH(63,45,7) & CRC-8 Matrix */}
          <div className="lg:col-span-7 rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-8 space-y-5 sm:space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline)] pb-5">
              <div className="space-y-1">
                <h4 className="font-display text-2xl font-medium text-[var(--theme-ink)]">
                  {t.contrast.bchTitle}
                </h4>
                <p className="text-xs text-[var(--theme-muted)] max-w-xl">{t.contrast.bchSummary}</p>
              </div>

              <label className="flex flex-col gap-1 text-xs text-[var(--theme-muted)]">
                <span>{t.contrast.wordInputLabel}</span>
                <div className="flex items-center rounded-xl border border-[var(--hairline-strong)] bg-[var(--theme-inset)] px-3 py-1.5 ltr-isolate">
                  <span className="font-mono-tech text-xs text-[var(--theme-muted)] me-1">0x</span>
                  <input
                    type="text"
                    value={hexInput}
                    onChange={(e) => handleHexChange(e.target.value)}
                    maxLength={4}
                    className="w-16 bg-transparent font-mono-tech text-sm font-medium text-[var(--theme-ink)] focus:outline-none"
                  />
                </div>
              </label>
            </div>

            {/* 16-bit Payload Interactive Row */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--theme-muted)]">
                <span>{t.playground.payloadLabel}</span>
              </div>
              <div className="payload-bits ltr-isolate grid grid-cols-8 sm:grid-cols-16 gap-1.5">
                {encoded.bits.slice(0, 16).map((bit, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => togglePayloadBit(i)}
                    className={`h-8 rounded-lg font-mono-tech text-xs border transition-all duration-150 cursor-pointer ${
                      bit === 1
                        ? 'bg-[var(--theme-action)] text-white border-[#1980DA]'
                        : 'bg-[var(--theme-inset)] text-[var(--theme-ink)] border-[var(--hairline)] hover:border-[#1980DA]'
                    }`}
                  >
                    {bit}
                  </button>
                ))}
              </div>
            </div>

            {/* 42-bit Transmitted Codeword (Payload + CRC + BCH Parity) with Clickable Flips */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[var(--theme-muted)]">{t.contrast.bitFlipPrompt}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={flipRandomBit}
                    data-testid="bch-flip-random"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--theme-inset)] px-3.5 py-1.5 text-xs font-medium text-[var(--theme-ink)] hover:border-[#1980DA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle size={13} aria-hidden="true" />
                    <span>{t.contrast.injectNoiseLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlippedIndices([])}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] px-3.5 py-1.5 text-xs text-[var(--theme-muted)] hover:text-[var(--theme-ink)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>{t.contrast.clearFlips}</span>
                  </button>
                </div>
              </div>

              <div className="ltr-isolate grid grid-cols-7 sm:grid-cols-14 gap-1.5">
                {encoded.bits.map((bit, idx) => {
                  const isFlipped = flippedIndices.includes(idx);
                  const shownBit = isFlipped ? bit ^ 1 : bit;
                  const segment =
                    idx < 16 ? 'data' : idx < 24 ? 'crc' : 'bch';
                  const wasCorrected = decodeResult.flippedPositions.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleCorruptBit(idx)}
                      title={`Bit ${idx} (${segment.toUpperCase()})`}
                      className={`h-9 rounded-lg flex flex-col items-center justify-center border font-mono-tech text-xs transition-all duration-150 cursor-pointer ${
                        isFlipped
                          ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                          : segment === 'data'
                            ? 'bg-[var(--theme-surface)] text-[var(--theme-ink)] border-[var(--hairline-strong)]'
                            : segment === 'crc'
                              ? 'bg-[var(--theme-inset)] text-[var(--theme-ink)] border-[var(--hairline)]'
                              : 'bg-[var(--theme-highlight)] text-[var(--theme-accent)] border-[#1980DA]/30'
                      }`}
                    >
                      <span>{shownBit}</span>
                      <span className="text-[9px] opacity-70">
                        {wasCorrected ? '✓' : segment === 'data' ? 'D' : segment === 'crc' ? 'C' : 'P'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Syndrome & CRC Telemetry Readout */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-[var(--hairline)]">
              <div>
                <div className="text-xs text-[var(--theme-muted)]">{t.contrast.flipsCountLabel}</div>
                <div className="mt-1 font-mono-tech text-lg font-medium text-[var(--theme-ink)]">
                  {flippedIndices.length} / 3
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--theme-muted)]">{t.contrast.crcLabel}</div>
                <div
                  className={`mt-1 text-sm font-medium ${
                    decodeResult.crcValid ? 'text-[var(--theme-success)]' : 'text-[var(--theme-danger)]'
                  }`}
                >
                  {decodeResult.crcValid ? `✓ ${t.contrast.valid}` : `✖ ${t.contrast.invalid}`}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--theme-muted)]">{t.contrast.recoveredLabel}</div>
                <div
                  className={`mt-1 font-mono-tech text-lg font-medium ${
                    decodeResult.correctedCode !== null ? 'text-[var(--theme-accent)]' : 'text-[var(--theme-danger)]'
                  }`}
                >
                  {decodeResult.correctedCode !== null
                    ? formatCode(decodeResult.correctedCode)
                    : t.contrast.unrecoverable}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
