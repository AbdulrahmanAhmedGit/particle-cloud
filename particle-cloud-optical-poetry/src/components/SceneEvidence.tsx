import React, { useMemo, useState } from 'react';
import { FileText, Download } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  COLOR_EXPERIMENT_ROWS,
  ColorReadRow,
  PACKET_LOSS_ROWS,
  REPRODUCE_COMMANDS,
} from '../data/researchData';

type Pipeline = ColorReadRow['pipeline'];
type LossMetric = 'completion10s' | 'medianLatency' | 'p95Latency';

export const SceneEvidence: React.FC = () => {
  const { t } = useLanguage();
  const [pipeline, setPipeline] = useState<Pipeline>('color_retry');
  const [selectedBytes, setSelectedBytes] = useState<4 | 27 | 32>(27);
  const [lossMetric, setLossMetric] = useState<LossMetric>('completion10s');

  const filteredColorRows = useMemo(
    () => COLOR_EXPERIMENT_ROWS.filter((r) => r.pipeline === pipeline),
    [pipeline],
  );

  const filteredLossRows = useMemo(
    () => PACKET_LOSS_ROWS.filter((r) => r.bytes === selectedBytes),
    [selectedBytes],
  );

  const hues: Array<ColorReadRow['hueKey']> = ['blue', 'purple', 'green', 'pink'];
  const widths: Array<100 | 140 | 200> = [100, 140, 200];

  const conditions: Array<{
    key: 'none' | 'indep5' | 'indep15' | 'burst15';
    loss: 0 | 0.05 | 0.15;
    channel: 'independent' | 'burst';
  }> = [
    { key: 'none', loss: 0, channel: 'independent' },
    { key: 'indep5', loss: 0.05, channel: 'independent' },
    { key: 'indep15', loss: 0.15, channel: 'independent' },
    { key: 'burst15', loss: 0.15, channel: 'burst' },
  ];

  const maxLossScale = useMemo(() => {
    if (lossMetric === 'completion10s') return 100;
    const vals = filteredLossRows.map((r) =>
      lossMetric === 'medianLatency' ? r.medianS : r.p95S,
    );
    return Math.max(10, Math.ceil(Math.max(...vals) / 5) * 5);
  }, [filteredLossRows, lossMetric]);

  return (
    <section id="evidence" className="border-b border-[var(--hairline)] bg-[var(--theme-inset)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-10 sm:py-14 lg:py-17 space-y-9 sm:space-y-14">
        {/* Header */}
        <div className="max-w-3xl space-y-4">
          <h3 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[var(--theme-ink)] leading-[1.12]">
            {t.evidence.title}
          </h3>
          <p className="max-w-[54ch] text-base text-[var(--theme-body)] leading-relaxed">{t.evidence.subtitle}</p>
        </div>

        {/* Chart 1: Color & Canvas Width Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h4 className="font-display text-2xl font-medium text-[var(--theme-ink)]">
              {t.evidence.colorChart.title}
            </h4>

            <div className="flex flex-wrap gap-1.5 pt-2" role="tablist">
              {(['color_read', 'color_retry', 'color_128'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={pipeline === p}
                  onClick={() => setPipeline(p)}
                  data-testid={`evidence-pipeline-${p}`}
                  className={`rounded-full px-4 py-2 text-xs font-medium border cursor-pointer transition-all duration-200 whitespace-nowrap ${
                    pipeline === p
                      ? 'bg-[var(--theme-primary)] text-white border-[#171717] shadow-2xs'
                      : 'bg-[var(--theme-surface)] text-[var(--theme-body)] border-[var(--hairline)] hover:border-[#1980DA]'
                  }`}
                >
                  {t.evidence.colorChart.pipelineLabels[p]}
                </button>
              ))}
            </div>

            <details className="editorial-detail">
              <summary>{t.detail.conditions}</summary>
              <p>{t.evidence.colorChart.subtitle}</p>
              <p>{t.evidence.colorChart.sixHueCallout}</p>
            </details>
          </div>

          <div className="lg:col-span-7 rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-5 sm:space-y-6">
            <div className="space-y-5">
              {hues.map((hue) => {
                const rowsForHue = filteredColorRows.filter((r) => r.hueKey === hue);
                const swatch = rowsForHue[0]?.tint ?? '#1980da';
                return (
                  <div key={hue} className="space-y-2 border-b border-[var(--hairline)] pb-4 last:border-b-0 last:pb-0">
                    <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--theme-ink)]">
                      <span
                        className="inline-block w-3 h-3 rounded-full border border-black/20"
                        style={{ backgroundColor: swatch }}
                      />
                      <span>{t.evidence.colorChart.hueLabels[hue]}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {widths.map((w) => {
                        const row = rowsForHue.find((r) => r.canvasWidthPx === w);
                        const correct = row?.correct ?? 0;
                        const pct = (correct / 9) * 100;
                        return (
                          <div key={w} className="space-y-1">
                            <div className="flex justify-between text-[11px] font-mono-tech text-[var(--theme-muted)]">
                              <span>{w} px</span>
                              <span className="text-[var(--theme-ink)] font-medium">{correct} / 9</span>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-[var(--theme-inset)] overflow-hidden ltr-isolate">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{ width: `${pct}%`, backgroundColor: swatch }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Chart 2: Packet-Loss Simulation (4,000 trials) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start pt-6 border-t border-[var(--hairline)]">
          <div className="lg:col-span-5 space-y-5">
            <h4 className="font-display text-2xl font-medium text-[var(--theme-ink)]">
              {t.evidence.lossChart.title}
            </h4>
            <details className="editorial-detail">
              <summary>{t.detail.conditions}</summary>
              <p>{t.evidence.lossChart.subtitle}</p>
            </details>

            {/* Payload Size Tabs */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[var(--theme-muted)]">
                {t.evidence.lossChart.lengthLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {([4, 27, 32] as const).map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setSelectedBytes(len)}
                    data-testid={`evidence-bytes-${len}`}
                    className={`rounded-full px-4 py-2 text-xs font-mono-tech border cursor-pointer transition-all duration-200 ${
                      selectedBytes === len
                        ? 'bg-[var(--theme-primary)] text-white border-[#171717]'
                        : 'bg-[var(--theme-surface)] text-[var(--theme-ink)] border-[var(--hairline)] hover:border-[#1980DA]'
                    }`}
                  >
                    {len} {t.evidence.lossChart.bytesUnit}
                  </button>
                ))}
              </div>
            </div>

            {/* Metric Selector */}
            <div className="flex flex-wrap gap-1.5">
              {(['completion10s', 'medianLatency', 'p95Latency'] as const).map((metric) => (
                <button
                  key={metric}
                  type="button"
                  onClick={() => setLossMetric(metric)}
                  className={`rounded-full px-3.5 py-1.5 text-xs border cursor-pointer transition-colors whitespace-nowrap ${
                    lossMetric === metric
                      ? 'border-[#1980DA] bg-[var(--theme-highlight)] text-[var(--theme-accent)] font-medium'
                      : 'border-[var(--hairline)] bg-[var(--theme-surface)] text-[var(--theme-muted)]'
                  }`}
                >
                  {t.evidence.lossChart.metricModeLabels[metric]}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-4 sm:space-y-5">
            <div className="flex items-center justify-between text-xs text-[var(--theme-muted)]">
              <span>{t.evidence.lossChart.metricModeLabels[lossMetric]}</span>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-2 rounded-full bg-[#A3A39E]" />
                  {t.evidence.lossChart.repeatOnly}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[var(--theme-accent)]">
                  <span className="inline-block w-3 h-2 rounded-full bg-[var(--theme-action)]" />
                  {t.evidence.lossChart.repeatPlusXor}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {conditions.map(({ key, loss, channel }) => {
                const noRepair = filteredLossRows.find(
                  (r) => r.loss === loss && r.channel === channel && !r.repair,
                );
                const withRepair = filteredLossRows.find(
                  (r) => r.loss === loss && r.channel === channel && r.repair,
                );
                const valA =
                  lossMetric === 'completion10s'
                    ? noRepair?.completedBy10sPct ?? 0
                    : lossMetric === 'medianLatency'
                      ? noRepair?.medianS ?? 0
                      : noRepair?.p95S ?? 0;
                const valB =
                  lossMetric === 'completion10s'
                    ? withRepair?.completedBy10sPct ?? 0
                    : lossMetric === 'medianLatency'
                      ? withRepair?.medianS ?? 0
                      : withRepair?.p95S ?? 0;

                const unit = lossMetric === 'completion10s' ? '%' : ' s';

                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[var(--theme-ink)]">
                        {t.evidence.lossChart.conditionLabels[key]}
                      </span>
                      <span className="font-mono-tech text-[var(--theme-muted)]">
                        {valA.toFixed(lossMetric === 'completion10s' ? 1 : 2)}
                        {unit} /{' '}
                        <strong className="text-[var(--theme-accent)]">
                          {valB.toFixed(lossMetric === 'completion10s' ? 1 : 2)}
                          {unit}
                        </strong>
                      </span>
                    </div>
                    <div className="space-y-1.5 ltr-isolate">
                      <div className="h-2.5 w-full rounded-full bg-[var(--theme-inset)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#A3A39E] transition-all duration-300"
                          style={{ width: `${Math.min(100, (valA / maxLossScale) * 100)}%` }}
                        />
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[var(--theme-inset)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--theme-action)] transition-all duration-300"
                          style={{ width: `${Math.min(100, (valB / maxLossScale) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Limitations, Reproducibility & Downloads */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 border-t border-[var(--hairline)] pt-8">
          <div className="lg:col-span-6 space-y-4">
            <h4 className="font-display text-2xl font-medium text-[var(--theme-ink)]">
              {t.evidence.limitationsTitle}
            </h4>
            <ul className="space-y-3 text-sm text-[var(--theme-body)] leading-relaxed list-disc ps-5">
              {t.evidence.limitationsList.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <details className="editorial-detail">
              <summary>{t.evidence.reproduceTitle}</summary>
              <pre className="ltr-isolate overflow-x-auto rounded-2xl bg-[var(--theme-surface)] border border-[var(--hairline)] p-4 font-mono-tech text-xs text-[var(--theme-ink)]">
                {REPRODUCE_COMMANDS}
              </pre>
            </details>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[var(--theme-muted)]">{t.evidence.downloadsTitle}</h4>
              <div className="flex flex-wrap gap-3">
                <a
                  href={`${import.meta.env.BASE_URL}paper/particle-cloud.pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--theme-surface)] px-4 py-2 text-xs font-medium text-[var(--theme-ink)] hover:border-[#1980DA] hover:text-[var(--theme-accent)] transition-colors"
                >
                  <FileText size={14} aria-hidden="true" />
                  <span>{t.evidence.downloadPaper}</span>
                </a>
                <a
                  href={`${import.meta.env.BASE_URL}paper/particle-cloud-0xB230.gif`}
                  download
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--theme-surface)] px-4 py-2 text-xs font-medium text-[var(--theme-ink)] hover:border-[#1980DA] hover:text-[var(--theme-accent)] transition-colors"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{t.evidence.downloadGif}</span>
                </a>
                <a
                  href={`${import.meta.env.BASE_URL}research/packet_loss.csv`}
                  download
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--theme-surface)] px-4 py-2 text-xs font-medium text-[var(--theme-ink)] hover:border-[#1980DA] hover:text-[var(--theme-accent)] transition-colors"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{t.evidence.downloadCsvs}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
