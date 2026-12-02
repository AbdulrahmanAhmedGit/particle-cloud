import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { simulateXorGroup } from '../engine/pureProtocol';

// Authentic first 5-byte group for payload "test": [LEN=4, 't', 'e', 's', 't']
const GROUP_SLOTS = [
  { idx: 0, label: 'd₀ · LEN', byte: 0x04, word: '0x4004' },
  { idx: 1, label: "d₁ · 't'", byte: 0x74, word: '0x4174' },
  { idx: 2, label: "d₂ · 'e'", byte: 0x65, word: '0x4265' },
  { idx: 3, label: "d₃ · 's'", byte: 0x73, word: '0x4373' },
  { idx: 4, label: "d₄ · 't'", byte: 0x74, word: '0x4474' },
];

export const SceneXorRepair: React.FC = () => {
  const { t } = useLanguage();
  const [droppedData, setDroppedData] = useState<number[]>([2]);
  const [parityDropped, setParityDropped] = useState<boolean>(false);

  const sim = useMemo(
    () =>
      simulateXorGroup(
        GROUP_SLOTS.map((s) => s.byte),
        droppedData,
        parityDropped,
      ),
    [droppedData, parityDropped],
  );

  const toggleDataSlot = (idx: number) => {
    setDroppedData((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
    );
  };

  const hexByte = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');

  return (
    <section id="xor" className="border-b border-[var(--hairline)] bg-[var(--theme-inset)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-10 sm:py-14 lg:py-17 space-y-7 sm:space-y-10">
        <div className="max-w-3xl space-y-4">
          <h3 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[var(--theme-ink)] leading-[1.12]">
            {t.xor.title}
          </h3>
          <p className="text-base text-[var(--theme-body)] leading-relaxed">{t.xor.subtitle}</p>
        </div>

        {/* Preset Scenario Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-y border-[var(--hairline)] py-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setDroppedData([2]);
                setParityDropped(false);
              }}
              className="rounded-full px-3.5 py-1.5 text-xs border border-[var(--hairline-strong)] bg-[var(--theme-surface)] hover:border-[#1980DA] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.xor.dropOnePreset}
            </button>
            <button
              type="button"
              onClick={() => {
                setDroppedData([1, 3]);
                setParityDropped(false);
              }}
              className="rounded-full px-3.5 py-1.5 text-xs border border-[var(--hairline-strong)] bg-[var(--theme-surface)] hover:border-[#1980DA] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.xor.dropTwoPreset}
            </button>
            <button
              type="button"
              onClick={() => {
                setDroppedData([2]);
                setParityDropped(true);
              }}
              className="rounded-full px-3.5 py-1.5 text-xs border border-[var(--hairline-strong)] bg-[var(--theme-surface)] hover:border-[#1980DA] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.xor.dropParityPreset}
            </button>
            <button
              type="button"
              onClick={() => {
                setDroppedData([]);
                setParityDropped(false);
              }}
              className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs border border-[var(--hairline)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>{t.xor.resetGroup}</span>
            </button>
          </div>
        </div>

        {/* Interactive 5 Data Slots + 1 Parity Slot (LTR scientific packet order) */}
        <div className="ltr-isolate grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-4">
          {GROUP_SLOTS.map((slot) => {
            const isDropped = droppedData.includes(slot.idx);
            const isRecovered =
              sim.status === 'recoverable' && sim.recoveredIndex === slot.idx;
            return (
              <button
                key={slot.idx}
                type="button"
                onClick={() => toggleDataSlot(slot.idx)}
                data-testid={`xor-slot-${slot.idx}`}
                className={`rounded-2xl p-3.5 sm:p-5 border text-left transition-all duration-200 cursor-pointer ${
                  isRecovered
                    ? 'border-[#1980DA] bg-[var(--theme-highlight)] shadow-xs'
                    : isDropped
                      ? 'border-[#B91C1C]/50 bg-[var(--theme-surface)] border-dashed'
                      : 'border-[var(--hairline-strong)] bg-[var(--theme-surface)] hover:border-[#1980DA]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--theme-muted)]">
                  <span>{slot.label}</span>
                  <span>{slot.word}</span>
                </div>

                <div className="mt-3 sm:mt-4 font-mono-tech text-xl sm:text-2xl font-medium">
                  {isDropped && !isRecovered ? (
                    <span className="text-[var(--theme-danger)]">??</span>
                  ) : isRecovered ? (
                    <span className="text-[var(--theme-accent)]">0x{hexByte(sim.recoveredValue!)}</span>
                  ) : (
                    <span className="text-[var(--theme-ink)]">0x{hexByte(slot.byte)}</span>
                  )}
                </div>

                <div className="mt-3 text-xs font-medium">
                  {isRecovered ? (
                    <span className="text-[var(--theme-accent)]">✓ XOR</span>
                  ) : isDropped ? (
                    <span className="text-[var(--theme-danger)]">{t.xor.missingLabel}</span>
                  ) : (
                    <span className="text-[var(--theme-muted)]">{t.xor.presentLabel}</span>
                  )}
                </div>
              </button>
            );
          })}

          {/* Parity Slot */}
          <button
            type="button"
            onClick={() => setParityDropped((p) => !p)}
            data-testid="xor-slot-parity"
            className={`rounded-2xl p-3.5 sm:p-5 border text-left transition-all duration-200 cursor-pointer ${
              parityDropped
                ? 'border-[#B91C1C]/50 bg-[var(--theme-surface)] border-dashed'
                : 'border-[#171717] bg-[var(--theme-primary)] text-white shadow-xs'
            }`}
          >
            <div
              className={`flex items-center justify-between text-[11px] font-mono-tech ${
                parityDropped ? 'text-[var(--theme-muted)]' : 'text-white/70'
              }`}
            >
              <span>{t.xor.paritySlotLabel}</span>
              <span>0x63{hexByte(sim.parityByte)}</span>
            </div>

            <div className="mt-3 sm:mt-4 font-mono-tech text-xl sm:text-2xl font-medium">
              {parityDropped ? (
                <span className="text-[var(--theme-danger)]">??</span>
              ) : (
                <span>0x{hexByte(sim.parityByte)}</span>
              )}
            </div>

            <div className="mt-3 text-xs font-medium">
              {parityDropped ? (
                <span className="text-[var(--theme-danger)]">{t.xor.missingLabel}</span>
              ) : (
                <span className="text-white/80">{t.xor.presentLabel}</span>
              )}
            </div>
          </button>
        </div>

        {/* Algebraic Reconstruction Equation & Status */}
        <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-8 space-y-4">
          <div role="status" className="space-y-2">
            <div
              data-testid="xor-status-text"
              className={`text-base font-semibold ${
                sim.status === 'complete'
                  ? 'text-[var(--theme-success)]'
                  : sim.status === 'recoverable'
                    ? 'text-[var(--theme-accent)]'
                    : 'text-[var(--theme-danger)]'
              }`}
            >
              {t.xor.status[sim.status]}
            </div>
            <p className="text-sm text-[var(--theme-body)] leading-relaxed">{t.xor.explanation[sim.status]}</p>
          </div>

          <details className="editorial-detail">
            <summary>{t.detail.repair}</summary>
            <div className="ltr-isolate rounded-2xl border border-[var(--hairline)] bg-[var(--theme-inset)] p-3.5 sm:p-5 font-mono-tech text-xs space-y-2 overflow-x-auto">
            <div className="text-[var(--theme-muted)]">
              P₀ = {GROUP_SLOTS.map((s) => hexByte(s.byte)).join(' ⊕ ')} ={' '}
              <span className="text-[var(--theme-ink)] font-semibold">{hexByte(sim.parityByte)}</span>
            </div>
            {sim.status === 'recoverable' && sim.recoveredIndex !== null && (
              <div className="text-[var(--theme-accent)] pt-2 border-t border-[var(--hairline)]">
                d̂_{sim.recoveredIndex} = {hexByte(sim.parityByte)} ⊕{' '}
                {GROUP_SLOTS.filter((s) => s.idx !== sim.recoveredIndex)
                  .map((s) => hexByte(s.byte))
                  .join(' ⊕ ')}{' '}
                = <strong>0x{hexByte(sim.recoveredValue!)}</strong>
              </div>
            )}
            </div>
            <p>{t.xor.lengthNote}</p>
          </details>
        </div>
      </div>
    </section>
  );
};
