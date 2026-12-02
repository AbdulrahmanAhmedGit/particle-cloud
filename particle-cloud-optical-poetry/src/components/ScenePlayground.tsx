import React, { useMemo, useRef, useState } from 'react';
import { Download, Upload, ScanEye, RotateCcw, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  NumericInputMode,
  PlaygroundConfig,
  formatCode,
  generatePythonSnippet,
  parseNumericInput,
  utf8ByteLength,
} from '../engine/pureProtocol';
import {
  OpticalGifVerification,
  exportParticleCloudGif,
  verifyGifByOpticalPixels,
} from '../engine/gifExporter';
import { ParticleCloudCanvas } from './ParticleCloudCanvas';

const DEFAULT_CONFIG: PlaygroundConfig = {
  inputMode: 'text',
  text: 'مرحبا 🌊',
  numericValue: '0xB230',
  style: 'auto',
  size: 450,
  zoom: 1,
  seed: 0xf501d,
  particles: 24000,
  shellFraction: 0.68,
  rotation: 0.105,
  fold: 1,
  dust: 5250,
  filaments: 1,
  motion: 1,
  tint: '#1980da',
  background: '#ffffff',
  contrast: 1,
  frames: 36,
  frameMs: 80,
  packetMs: 240,
  blendMs: 72,
  palette: 256,
  repair: false,
  embedText: true,
};

export const ScenePlayground: React.FC = () => {
  const { t } = useLanguage();
  const [config, setConfig] = useState<PlaygroundConfig>(DEFAULT_CONFIG);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activePacketInfo, setActivePacketInfo] = useState<{
    word: number;
    packetIndex: number;
    totalPackets: number;
  }>({ word: 0xb230, packetIndex: 0, totalPackets: 1 });

  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState<OpticalGifVerification | null>(null);
  const [decodeError, setDecodeError] = useState<string | null>(null);
  const [copiedPython, setCopiedPython] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const textBytes = useMemo(() => utf8ByteLength(config.text), [config.text]);
  const numericValidation = useMemo(() => {
    if (config.inputMode === 'text') return null;
    return parseNumericInput(config.numericValue, config.inputMode);
  }, [config.inputMode, config.numericValue]);

  const payloadError = useMemo(() => {
    if (config.inputMode === 'text') {
      if (textBytes === 0) return t.playground.emptyPayloadError;
      if (textBytes > 32) return t.playground.byteLimitExceeded;
      return null;
    }
    if (!numericValidation?.ok) {
      return numericValidation?.reason === 'empty'
        ? t.playground.emptyPayloadError
        : t.playground.invalidNumericError;
    }
    return null;
  }, [config.inputMode, textBytes, numericValidation, t.playground]);

  const pythonCode = useMemo(() => generatePythonSnippet(config), [config]);

  const update = <K extends keyof PlaygroundConfig>(key: K, val: PlaygroundConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: val }));
  };

  const applyPreset = (preset: 'cobalt' | 'amethyst' | 'emerald' | 'rose' | 'arabic') => {
    if (preset === 'cobalt') {
      setConfig({
        ...DEFAULT_CONFIG,
        inputMode: 'hex',
        numericValue: '0xB230',
        style: 'classic',
        tint: '#1980da',
        background: '#ffffff',
      });
    } else if (preset === 'amethyst') {
      setConfig({
        ...DEFAULT_CONFIG,
        inputMode: 'text',
        text: 'Optical',
        style: 'shell',
        tint: '#913fc0',
        background: '#ffffff',
        fold: 1.25,
      });
    } else if (preset === 'emerald') {
      setConfig({
        ...DEFAULT_CONFIG,
        inputMode: 'hex',
        numericValue: '0x4F2A',
        style: 'classic',
        tint: '#087a51',
        background: '#ffffff',
      });
    } else if (preset === 'rose') {
      setConfig({
        ...DEFAULT_CONFIG,
        inputMode: 'hex',
        numericValue: '0xB107',
        style: 'shell',
        tint: '#edabcf',
        background: '#ffffff',
      });
    } else if (preset === 'arabic') {
      setConfig({
        ...DEFAULT_CONFIG,
        inputMode: 'text',
        text: 'مرحبا 🌊',
        style: 'shell',
        tint: '#1980da',
        background: '#ffffff',
        repair: true,
      });
    }
  };

  const handleExportGif = async () => {
    if (payloadError || exporting) return;
    setExporting(true);
    setExportProgress(0);
    setDecodeError(null);
    try {
      const result = await exportParticleCloudGif(config, (p) => setExportProgress(p));
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        config.inputMode === 'text'
          ? 'particle-cloud-message.gif'
          : `particle-cloud-${formatCode(numericValidation && numericValidation.ok ? numericValidation.value : 0)}.gif`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDecodeError(err instanceof Error ? err.message : 'GIF export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleVerifyPixels = async () => {
    if (payloadError || verifying) return;
    setVerifying(true);
    setDecodeError(null);
    try {
      // Strictly disable GIF comment metadata when testing optical pixel verification
      const rendered = await exportParticleCloudGif({ ...config, embedText: false });
      const result = await verifyGifByOpticalPixels(rendered.bytes);
      setVerification(result);
    } catch (err) {
      setDecodeError(err instanceof Error ? err.message : 'Optical scan failed');
    } finally {
      setVerifying(false);
    }
  };

  const handleUploadGif = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setVerifying(true);
    setDecodeError(null);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const result = await verifyGifByOpticalPixels(buf);
      setVerification(result);
    } catch (err) {
      setDecodeError(err instanceof Error ? err.message : 'Could not parse GIF file');
    } finally {
      setVerifying(false);
    }
  };

  const handleCopyPython = async () => {
    try {
      await navigator.clipboard.writeText(pythonCode);
      setCopiedPython(true);
      window.setTimeout(() => setCopiedPython(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const effectiveStyle =
    config.style === 'auto' ? (config.inputMode === 'text' ? 'shell' : 'classic') : config.style;

  return (
    <section id="playground" className="optical-lab">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-10 sm:py-14 lg:py-17 space-y-7 sm:space-y-10">
        <div className="max-w-3xl space-y-4">
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[var(--theme-ink)] leading-[1.12]">
            {t.playground.title}
          </h2>
          <p className="max-w-[54ch] text-base text-[var(--theme-body)] leading-relaxed">{t.playground.subtitle}</p>
        </div>

        {/* Curated Studies Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--hairline)] py-3">
          <span className="text-xs font-medium text-[var(--theme-muted)]">{t.playground.presetsLabel}</span>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {(
              ['cobalt', 'amethyst', 'emerald', 'rose', 'arabic'] as const
            ).map((presetKey) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => applyPreset(presetKey)}
                data-testid={`preset-${presetKey}`}
                className="rounded-full px-3 py-1 sm:px-4 sm:py-1.5 text-[11px] sm:text-xs font-medium border border-[var(--hairline-strong)] bg-[var(--theme-surface)] text-[var(--theme-ink)] hover:border-[#1980DA] hover:text-[var(--theme-accent)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                {t.playground.presets[presetKey]}
              </button>
            ))}
          </div>
        </div>

        <div className="playground-bench">
          <div className="playground-composer rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] p-4 sm:p-6 space-y-4">
              {/* Input Mode Selector */}
              <div className="flex flex-wrap gap-1 border-b border-[var(--hairline)] pb-4">
                {(['text', 'hex', 'binary', 'decimal', 'octal'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => update('inputMode', m)}
                    aria-pressed={config.inputMode === m}
                    data-testid={`playground-mode-${m}`}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap transition-all duration-150 ${
                      config.inputMode === m
                        ? 'bg-[var(--theme-primary)] text-white shadow-2xs'
                        : 'text-[var(--theme-muted)] hover:text-[var(--theme-ink)] hover:bg-[var(--theme-highlight)]'
                    }`}
                  >
                    {t.playground.modeLabels[m]}
                  </button>
                ))}
              </div>

              {/* Payload Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="playground-payload-input" className="font-medium text-[var(--theme-ink)]">
                    {t.playground.payloadLabel}
                  </label>
                  {config.inputMode === 'text' && (
                    <span
                      data-testid="playground-byte-counter"
                      className={`font-mono-tech ${
                        textBytes > 32 || textBytes === 0 ? 'text-[var(--theme-danger)]' : 'text-[var(--theme-muted)]'
                      }`}
                    >
                      {textBytes} / 32 {t.playground.byteCounter}
                    </span>
                  )}
                </div>

                {config.inputMode === 'text' ? (
                  <input
                    id="playground-payload-input"
                    type="text"
                    value={config.text}
                    onChange={(e) => update('text', e.target.value)}
                    dir="auto"
                    data-testid="playground-text-input"
                    className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--theme-inset)] px-4 py-2.5 text-sm text-[var(--theme-ink)] focus:border-[#1980DA] focus:outline-none transition-colors"
                  />
                ) : (
                  <input
                    id="playground-payload-input"
                    type="text"
                    inputMode={config.inputMode === 'hex' ? 'text' : 'numeric'}
                    autoCapitalize="off"
                    spellCheck={false}
                    value={config.numericValue}
                    onChange={(e) =>
                      update('numericValue', e.target.value as PlaygroundConfig['numericValue'])
                    }
                    dir="ltr"
                    data-testid="playground-numeric-input"
                    className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--theme-inset)] px-4 py-2.5 font-mono-tech text-sm text-[var(--theme-ink)] focus:border-[#1980DA] focus:outline-none transition-colors"
                  />
                )}

                {payloadError && (
                  <p className="text-xs text-[var(--theme-danger)]" data-testid="playground-payload-error">
                    {payloadError}
                  </p>
                )}
              </div>
          </div>

          <div className="playground-specimen space-y-5 sm:space-y-6">
            <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-3 sm:p-6">
              <div className="mx-auto max-w-[540px] aspect-square overflow-hidden rounded-2xl bg-white">
                <ParticleCloudCanvas
                  word={
                    config.inputMode !== 'text' && numericValidation?.ok
                      ? numericValidation.value
                      : 0xb230
                  }
                  text={config.inputMode === 'text' && !payloadError ? config.text : undefined}
                  style={config.style}
                  tint={config.tint}
                  background={config.background}
                  contrast={config.contrast}
                  particles={config.particles}
                  shellFraction={config.shellFraction}
                  dust={config.dust}
                  filaments={config.filaments}
                  rotation={config.rotation}
                  fold={config.fold}
                  motion={config.motion}
                  seed={config.seed}
                  zoom={config.zoom}
                  packetMs={config.packetMs}
                  blendMs={config.blendMs}
                  repair={config.repair}
                  onPacketChange={setActivePacketInfo}
                  ariaLabel={t.playground.title}
                  testId="playground-canvas"
                  className="w-full h-full"
                />
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--theme-muted)]">
                <div className="flex items-center gap-4 font-mono-tech">
                  <span>{formatCode(activePacketInfo.word)}</span>
                  {activePacketInfo.totalPackets > 1 && (
                    <span>{activePacketInfo.packetIndex + 1} / {activePacketInfo.totalPackets}</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportGif}
                    disabled={Boolean(payloadError) || exporting}
                    data-testid="playground-export-gif"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-primary)] text-white px-3 sm:px-4 py-2 text-xs font-medium hover:bg-[var(--theme-action)] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>
                      {exporting
                        ? `${t.playground.controls.exporting} ${Math.round(exportProgress * 100)}%`
                        : t.playground.controls.exportGif}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleVerifyPixels}
                    disabled={Boolean(payloadError) || verifying}
                    data-testid="playground-verify-pixels"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#1980DA] text-[var(--theme-accent)] bg-[var(--theme-surface)] px-3 sm:px-4 py-2 text-xs font-medium hover:bg-[var(--theme-highlight)] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ScanEye size={14} aria-hidden="true" />
                    <span>
                      {verifying
                        ? t.playground.controls.verifying
                        : t.playground.controls.verifyPixels}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={verifying}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--theme-surface)] text-[var(--theme-ink)] px-3 sm:px-4 py-2 text-xs font-medium hover:border-[#1980DA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Upload size={14} aria-hidden="true" />
                    <span>{t.playground.controls.uploadGif}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/gif,.gif"
                    onChange={handleUploadGif}
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            {/* Optical Pixel Verification Result */}
            <div aria-live="polite">
              {(verifying || verification || decodeError) && (
                <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] p-4 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--theme-ink)]">
                      {t.playground.decoderPanel.title}
                    </h3>
                    <span className="text-[11px] text-[var(--theme-muted)]">
                      {t.playground.decoderPanel.privacyNote}
                    </span>
                  </div>

                  {decodeError && <p className="text-xs text-[var(--theme-danger)]">{decodeError}</p>}

                  {verifying && <p className="text-sm">{t.playground.controls.verifying}</p>}

                  {verification && (
                    <div className="space-y-3 pt-1" data-testid="playground-verification-result">
                      {verification.method === 'optical_pixels_text' && (
                        <div className="space-y-1">
                          <div className="text-xs font-medium text-[var(--theme-success)]">
                            ✓ {t.playground.decoderPanel.pixelSuccessText} ({verification.frameCount}{' '}
                            {t.playground.decoderPanel.framesDecoded})
                          </div>
                          <div
                            dir="auto"
                            className="rounded-xl border border-[var(--hairline)] bg-[var(--theme-inset)] px-4 py-2.5 text-base font-medium text-[var(--theme-ink)]"
                          >
                            {verification.recoveredText}
                          </div>
                        </div>
                      )}

                      {verification.method === 'optical_pixels_numeric' && (
                        <div className="space-y-1">
                          <div className="text-xs font-medium text-[var(--theme-success)]">
                            ✓ {t.playground.decoderPanel.pixelSuccessNumeric} ({verification.frameCount}{' '}
                            {t.playground.decoderPanel.framesDecoded})
                          </div>
                          <div className="font-mono-tech text-lg font-semibold text-[var(--theme-accent)]">
                            {formatCode(verification.recoveredNumericCode!)}
                          </div>
                        </div>
                      )}

                      {verification.method === 'failed' && (
                        <div className="text-xs text-[var(--theme-danger)]">
                          ✖ {t.playground.decoderPanel.pixelFailure} ({verification.frameCount}{' '}
                          {t.playground.decoderPanel.framesDecoded})
                        </div>
                      )}

                      <div className="text-[11px] text-[var(--theme-muted)]">
                        {verification.embeddedCommentText !== null ? (
                          <span>
                            {t.playground.decoderPanel.commentNotice}{' '}
                            <span className="font-mono-tech text-[var(--theme-ink)]">
                              {verification.embeddedCommentText}
                            </span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="playground-settings space-y-5 sm:space-y-6">
            <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-4 sm:space-y-5">
              {/* Renderer Style */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[var(--theme-ink)]">
                  {t.playground.controls.style}
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--theme-inset)] p-1 border border-[var(--hairline)]">
                  {(['auto', 'classic', 'shell'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => update('style', s)}
                      className={`rounded-full py-1.5 text-xs font-medium cursor-pointer transition-all duration-150 ${
                        config.style === s ? 'bg-[var(--theme-surface)] text-[var(--theme-ink)] shadow-xs' : 'text-[var(--theme-muted)]'
                      }`}
                    >
                      {t.playground.styleLabels[s]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color & Contrast */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                <label className="space-y-1.5 text-xs">
                  <span className="block text-[var(--theme-muted)]">{t.playground.controls.tint}</span>
                  <div className="flex items-center gap-2 rounded-full border border-[var(--hairline)] px-2.5 sm:px-3.5 py-1.5 bg-[var(--theme-inset)]">
                    <input
                      type="color"
                      value={config.tint}
                      onChange={(e) => update('tint', e.target.value)}
                      className="swatch-circle w-6 h-6 shrink-0 cursor-pointer"
                    />
                    <span className="font-mono-tech text-xs text-[var(--theme-ink)] truncate">{config.tint}</span>
                  </div>
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="block text-[var(--theme-muted)]">{t.playground.controls.background}</span>
                  <div className="flex items-center gap-2 rounded-full border border-[var(--hairline)] px-2.5 sm:px-3.5 py-1.5 bg-[var(--theme-inset)]">
                    <input
                      type="color"
                      value={config.background}
                      onChange={(e) => update('background', e.target.value)}
                      className="swatch-circle w-6 h-6 shrink-0 cursor-pointer"
                    />
                    <span className="font-mono-tech text-xs text-[var(--theme-ink)] truncate">
                      {config.background}
                    </span>
                  </div>
                </label>
              </div>

              {/* Primary Optical Sliders */}
              <div className="space-y-4 pt-1">
                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--theme-body)]">{t.playground.controls.contrast}</span>
                    <span className="font-mono-tech">{config.contrast.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={2.2}
                    step={0.05}
                    value={config.contrast}
                    onChange={(e) => update('contrast', Number(e.target.value))}
                    className="instrument-slider w-full ltr-isolate"
                  />
                </label>

                {effectiveStyle === 'shell' ? (
                  <>
                    <label className="block space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-[var(--theme-body)]">{t.playground.controls.particles}</span>
                        <span className="font-mono-tech">{config.particles}</span>
                      </div>
                      <input
                        type="range"
                        min={4000}
                        max={50000}
                        step={1000}
                        value={config.particles}
                        onChange={(e) => update('particles', Number(e.target.value))}
                        className="instrument-slider w-full ltr-isolate"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-[var(--theme-body)]">{t.playground.controls.fold}</span>
                        <span className="font-mono-tech">{config.fold.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={2}
                        step={0.05}
                        value={config.fold}
                        onChange={(e) => update('fold', Number(e.target.value))}
                        className="instrument-slider w-full ltr-isolate"
                      />
                    </label>
                  </>
                ) : (
                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[var(--theme-body)]">{t.playground.controls.dust}</span>
                      <span className="font-mono-tech">{config.dust}</span>
                    </div>
                    <input
                      type="range"
                      min={500}
                      max={15000}
                      step={250}
                      value={config.dust}
                      onChange={(e) => update('dust', Number(e.target.value))}
                      className="instrument-slider w-full ltr-isolate"
                    />
                  </label>
                )}

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--theme-body)]">{t.playground.controls.motion}</span>
                    <span className="font-mono-tech">{config.motion.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3}
                    step={0.05}
                    value={config.motion}
                    onChange={(e) => update('motion', Number(e.target.value))}
                    className="instrument-slider w-full ltr-isolate"
                  />
                </label>
              </div>

              {/* Protocol Toggles */}
              <div className="flex flex-col gap-2.5 pt-2 border-t border-[var(--hairline)] text-xs text-[var(--theme-ink)]">
                {config.inputMode === 'text' && (
                  <>
                    <label className="inline-flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.repair}
                        onChange={(e) => update('repair', e.target.checked)}
                        className="w-4 h-4 accent-[#1980DA]"
                      />
                      <span>{t.playground.controls.repair}</span>
                    </label>
                    <label className="inline-flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.embedText}
                        onChange={(e) => update('embedText', e.target.checked)}
                        className="w-4 h-4 accent-[#1980DA]"
                      />
                      <span>{t.playground.controls.embedText}</span>
                    </label>
                  </>
                )}
              </div>

              {/* Advanced Timing & Geometry Accordion */}
              <div className="border-t border-[var(--hairline)] pt-3">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  aria-expanded={showAdvanced}
                  className="w-full flex items-center justify-between text-xs font-medium text-[var(--theme-body)] hover:text-[var(--theme-ink)] py-1 cursor-pointer"
                >
                  <span>{t.playground.controls.advancedToggle}</span>
                  {showAdvanced ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>

                {showAdvanced && (
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="text-[var(--theme-muted)]">{t.playground.controls.rotation}</span>
                      <input
                        type="number"
                        step={0.01}
                        min={-2}
                        max={2}
                        value={config.rotation}
                        onChange={(e) => update('rotation', Number(e.target.value) || 0)}
                        className="w-full rounded-xl border border-[var(--hairline)] bg-[var(--theme-inset)] px-3 py-1.5 font-mono-tech"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[var(--theme-muted)]">{t.playground.controls.seed}</span>
                      <input
                        type="number"
                        min={0}
                        max={4294967295}
                        value={config.seed}
                        onChange={(e) => update('seed', Math.max(0, Number(e.target.value) || 0))}
                        className="w-full rounded-xl border border-[var(--hairline)] bg-[var(--theme-inset)] px-3 py-1.5 font-mono-tech"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[var(--theme-muted)]">{t.playground.controls.frameMs}</span>
                      <input
                        type="number"
                        step={10}
                        min={20}
                        max={240}
                        value={config.frameMs}
                        onChange={(e) => {
                          const val = Math.max(20, Math.round((Number(e.target.value) || 80) / 10) * 10);
                          update('frameMs', val);
                        }}
                        className="w-full rounded-xl border border-[var(--hairline)] bg-[var(--theme-inset)] px-3 py-1.5 font-mono-tech"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[var(--theme-muted)]">{t.playground.controls.packetMs}</span>
                      <input
                        type="number"
                        step={40}
                        min={120}
                        max={600}
                        value={config.packetMs}
                        onChange={(e) => update('packetMs', Math.max(120, Number(e.target.value) || 240))}
                        className="w-full rounded-xl border border-[var(--hairline)] bg-[var(--theme-inset)] px-3 py-1.5 font-mono-tech"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[var(--theme-muted)]">{t.playground.controls.blendMs}</span>
                      <input
                        type="number"
                        step={8}
                        min={0}
                        max={config.packetMs}
                        value={config.blendMs}
                        onChange={(e) => update('blendMs', Math.max(0, Number(e.target.value) || 0))}
                        className="w-full rounded-xl border border-[var(--hairline)] bg-[var(--theme-inset)] px-3 py-1.5 font-mono-tech"
                      />
                    </label>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => setConfig(DEFAULT_CONFIG)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--hairline-strong)] py-1.5 text-xs text-[var(--theme-ink)] hover:border-[#1980DA] transition-colors cursor-pointer"
                      >
                        <RotateCcw size={12} aria-hidden="true" />
                        <span>{t.playground.controls.reset}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <details className="editorial-detail rounded-2xl border border-[var(--hairline)] px-4">
              <summary>{t.playground.pythonPanel.title}</summary>
              <div className="space-y-3 pb-3">
                <button type="button" onClick={handleCopyPython}
                  className="inline-flex items-center gap-2 text-sm text-[var(--theme-accent)]">
                  {copiedPython ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                  {copiedPython ? t.playground.pythonPanel.copied : t.playground.pythonPanel.copy}
                </button>
                <pre className="ltr-isolate overflow-x-auto rounded-xl bg-[var(--theme-inset)] p-4 font-mono-tech text-xs">{pythonCode}</pre>
                <p>{t.playground.pythonPanel.licenseReminder}{' '}
                  <a href="#licensing" className="underline underline-offset-2">{t.nav.licensing}</a>
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
};
