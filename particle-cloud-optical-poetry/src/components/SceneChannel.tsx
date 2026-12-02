import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, ScanSearch } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getAuthenticCloudApi, ScanResult } from '../engine/cloudBridge';
import { applyChannelDegradation, formatCode } from '../engine/pureProtocol';

const EXPECTED_WORD = 0xb230;

export const SceneChannel: React.FC = () => {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cleanBufferCacheRef = useRef<{ hue: string; data: Uint8ClampedArray } | null>(null);
  const [blurRadius, setBlurRadius] = useState<number>(0);
  const [noise, setNoise] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(1);
  const [tint, setTint] = useState<string>('#1980da');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  const renderAndScan = useCallback(
    (b: number, n: number, c: number, hue: string) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const api = getAuthenticCloudApi();
      let basePixels = cleanBufferCacheRef.current?.hue === hue
        ? cleanBufferCacheRef.current.data
        : null;

      if (!basePixels) {
        const tex = api.cloudCode.createTexture(EXPECTED_WORD, false);
        const renderClassic = api.createClassicParticleEngine({ seed: 0xf501d });

        ctx.resetTransform();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 450, 450);
        renderClassic(ctx, 0.8, tex);

        const recolor = api.cloudColorMap(hue, '#ffffff', 1);
        const cleanImg = ctx.getImageData(0, 0, 450, 450);
        if (recolor) recolor(cleanImg.data);
        basePixels = new Uint8ClampedArray(cleanImg.data);
        cleanBufferCacheRef.current = { hue, data: basePixels };
      }

      const degradedPixels = applyChannelDegradation(basePixels, 450, 450, {
        blurRadius: b,
        noise: n,
        contrast: c,
      });
      const degradedImg = new ImageData(new Uint8ClampedArray(degradedPixels), 450, 450);
      ctx.putImageData(degradedImg, 0, 0);

      const result = api.cloudCode.scanCloud(degradedImg);
      setScanResult(result);
    },
    [],
  );

  useEffect(() => {
    renderAndScan(blurRadius, noise, contrast, tint);
  }, [blurRadius, noise, contrast, tint, renderAndScan]);

  const handleReset = () => {
    setBlurRadius(0);
    setNoise(0);
    setContrast(1);
    setTint('#1980da');
  };

  const score = scanResult?.evidence?.score ?? 0;
  const decodedOk = scanResult?.code !== null && scanResult?.code !== undefined;
  const alignedOnly = !decodedOk && Boolean(scanResult?.aligned);

  return (
    <section id="channel" className="border-b border-[var(--hairline)] bg-[var(--theme-inset)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-10 sm:py-14 lg:py-17 space-y-8 sm:space-y-12">
        <div className="max-w-3xl space-y-4">
          <h3 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[var(--theme-ink)] leading-[1.12]">
            {t.channel.title}
          </h3>
          <p className="text-base text-[var(--theme-body)] leading-relaxed">{t.channel.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Degraded Optical Canvas */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="w-full max-w-[490px] rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-3 sm:p-4">
              <canvas
                ref={canvasRef}
                width={450}
                height={450}
                aria-label={t.channel.title}
                data-testid="channel-degraded-canvas"
                className="ltr-isolate block w-full aspect-square rounded-2xl bg-white"
              />
            </div>
          </div>

          {/* Controls + Real Decoder Readout */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-4 sm:space-y-5">
              <div className="space-y-4">
                <label className="block space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--theme-body)] font-medium">{t.channel.controls.blur}</span>
                    <span className="font-mono-tech text-[var(--theme-ink)]">{blurRadius} px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={1}
                    value={blurRadius}
                    onChange={(e) => setBlurRadius(Number(e.target.value))}
                    data-testid="channel-blur-slider"
                    className="instrument-slider w-full ltr-isolate"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--theme-body)] font-medium">{t.channel.controls.noise}</span>
                    <span className="font-mono-tech text-[var(--theme-ink)]">±{noise}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={noise}
                    onChange={(e) => setNoise(Number(e.target.value))}
                    data-testid="channel-noise-slider"
                    className="instrument-slider w-full ltr-isolate"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--theme-body)] font-medium">{t.channel.controls.contrast}</span>
                    <span className="font-mono-tech text-[var(--theme-ink)]">
                      {Math.round(contrast * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    data-testid="channel-contrast-slider"
                    className="instrument-slider w-full ltr-isolate"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-medium text-[var(--theme-body)]">
                    {t.channel.controls.tint}
                  </span>
                  <div className="flex items-center gap-2">
                    {[
                      { hex: '#1980da', name: t.evidence.colorChart.hueLabels.blue },
                      { hex: '#913fc0', name: t.evidence.colorChart.hueLabels.purple },
                      { hex: '#087a51', name: t.evidence.colorChart.hueLabels.green },
                      { hex: '#edabcf', name: t.evidence.colorChart.hueLabels.pink },
                    ].map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setTint(c.hex)}
                        aria-label={c.name}
                        className={`w-6 h-6 rounded-full border cursor-pointer transition-transform duration-200 ${
                          tint === c.hex ? 'border-[#171717] scale-115 shadow-xs' : 'border-black/15'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2 border-t border-[var(--hairline)]">
                <button
                  type="button"
                  onClick={() => renderAndScan(blurRadius, noise, contrast, tint)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-primary)] text-white px-4 py-2 text-xs font-medium hover:bg-[var(--theme-action)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ScanSearch size={14} aria-hidden="true" />
                  <span>{t.channel.controls.runScan}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--theme-surface)] px-4 py-2 text-xs font-medium text-[var(--theme-ink)] hover:border-[#1980DA] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{t.channel.controls.reset}</span>
                </button>
              </div>
            </div>

            {/* Genuine Decoder Result Panel */}
            <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-3.5 sm:space-y-4">
              <div className="flex items-center justify-between gap-4 border-b border-[var(--hairline)] pb-3">
                <span
                  data-testid="channel-scan-status"
                  role="status"
                  className={`text-sm font-medium ${
                    decodedOk
                      ? 'text-[var(--theme-success)]'
                      : alignedOnly
                        ? 'text-[var(--theme-warning)]'
                        : 'text-[var(--theme-danger)]'
                  }`}
                >
                  {decodedOk
                    ? `✓ ${t.channel.status.decoded}`
                    : alignedOnly
                      ? `▲ ${t.channel.status.alignedOnly}`
                      : `✖ ${t.channel.status.failed}`}
                </span>
              </div>

              <div>
                <div>
                  <div className="text-xs text-[var(--theme-muted)]">{t.channel.readout.decodedWord}</div>
                  <div
                    data-testid="channel-decoded-word"
                    className="mt-1 font-mono-tech text-lg font-medium text-[var(--theme-ink)]"
                  >
                    {decodedOk ? formatCode(scanResult!.code!) : '—'}
                  </div>
                </div>
              </div>
              <details className="editorial-detail">
                <summary>{t.detail.diagnostics}</summary>
                <dl className="grid grid-cols-2 gap-3">
                  <div><dt>{t.channel.readout.pilotScore}</dt><dd><bdi>{score.toFixed(3)}</bdi></dd></div>
                  <div><dt>{t.channel.readout.channelUsed}</dt><dd><bdi>{scanResult?.evidence?.channel ?? '—'}</bdi></dd></div>
                </dl>
                <p>{t.channel.readout.thresholdNote}</p>
              </details>
            </div>

            <p className="max-w-[54ch] px-1 text-sm text-[var(--theme-body)]">
              {t.channel.boundaryNotice}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
