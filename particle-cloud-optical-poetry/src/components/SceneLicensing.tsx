import React, { useState } from 'react';
import { ExternalLink, Scale } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  GIFENC_NOTICE_TEXT,
  LEGAL_META,
  LICENSE_CATEGORIES,
  REPO_URL,
} from '../data/legalData';
import licenseRawText from '../data/LICENSE.txt?raw';

type LegalTab = 'overview' | 'licenseText' | 'commercial' | 'notices';

export const SceneLicensing: React.FC = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<LegalTab>('overview');

  const tabs: LegalTab[] = ['overview', 'licenseText', 'commercial', 'notices'];

  return (
    <section id="licensing" className="border-b border-[var(--hairline)] bg-[var(--theme-inset)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-10 sm:py-14 lg:py-17 space-y-7 sm:space-y-10">
        {/* Header */}
        <div className="max-w-3xl space-y-4">
          <h3 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[var(--theme-ink)] leading-[1.12]">
            {t.licensing.title}
          </h3>
          <p className="max-w-[54ch] text-base text-[var(--theme-body)] leading-relaxed">{t.licensing.subtitle}</p>
        </div>

        {/* Official License Status & Copyright Notice */}
        <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline-strong)] soft-surface p-4 sm:p-6 space-y-2.5">
          <div className="flex items-start gap-3">
            <Scale size={18} className="text-[var(--theme-accent)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5 min-w-0">
              <div className="text-sm font-semibold text-[var(--theme-ink)]">
                {t.licensing.draftBannerTitle}
              </div>
              <p className="text-xs sm:text-sm text-[var(--theme-body)] leading-relaxed">
                {t.licensing.draftBannerBody}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono-tech text-[var(--theme-muted)]">
                <span>{LEGAL_META.copyrightLine}</span>
                <a
                  href={`mailto:${LEGAL_META.licensingEmail}`}
                  className="text-[var(--theme-accent)] hover:underline"
                >
                  {LEGAL_META.licensingEmail}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Legal Destination Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--hairline)] pb-3" role="tablist">
          {tabs.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab)}
                data-testid={`licensing-tab-${tab}`}
                className={`rounded-full px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium border transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#1980DA] bg-[var(--theme-action)] text-white shadow-2xs'
                    : 'border-[var(--hairline)] bg-[var(--theme-surface)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)] hover:border-[#1980DA]'
                }`}
              >
                {t.licensing.tabs[tab]}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview & Permission Matrix */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Editorial Permission Matrix */}
            <div className="rounded-3xl overflow-hidden bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface divide-y divide-[var(--hairline)]">
              {LICENSE_CATEGORIES.map((cat) => {
                const copy = t.licensing.categories[cat.id];
                return (
                  <div
                    key={cat.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 p-4 sm:p-6 items-baseline"
                  >
                    <div className="md:col-span-3 space-y-1">
                      <h4 className="text-base font-semibold text-[var(--theme-ink)]">{copy.name}</h4>
                    </div>
                    <div className="md:col-span-5 text-sm text-[var(--theme-body)] leading-relaxed">
                      {copy.summary}
                    </div>
                    <div className="md:col-span-4 text-xs text-[var(--theme-muted)] leading-relaxed">
                      {copy.conditions}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="max-w-3xl space-y-3 text-sm text-[var(--theme-body)]">
              <p>{t.licensing.overlapRule}</p>
              <p>{t.licensing.separateWorksBody}</p>
            </div>
          </div>
        )}

        {/* Tab 2: Verbatim English License */}
        {activeTab === 'licenseText' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--theme-muted)]">
              <span>{t.licensing.licenseDocNote}</span>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={`${REPO_URL}/blob/main/LICENSE`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--theme-accent)] hover:underline"
                >
                  <span>LICENSE</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
                <a
                  href={`${REPO_URL}/blob/main/LICENSING.md`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--theme-accent)] hover:underline"
                >
                  <span>LICENSING.md</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              </div>
            </div>
            <pre
              data-testid="licensing-verbatim-text"
              className="ltr-isolate max-h-[540px] overflow-y-auto rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 font-mono-tech text-[11px] sm:text-xs leading-relaxed text-[var(--theme-ink)] whitespace-pre-wrap"
            >
              {licenseRawText}
            </pre>
          </div>
        )}

        {/* Tab 3: Commercial & Institutional Authorization Guide (COMMERCIAL.md) */}
        {activeTab === 'commercial' && (
          <div className="rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)] pb-4">
              <h4 className="font-display text-2xl font-medium text-[var(--theme-ink)]">
                {t.licensing.commercialStepsTitle}
              </h4>
              <a
                href={`mailto:${LEGAL_META.licensingEmail}`}
                className="font-mono-tech text-xs text-[var(--theme-accent)] hover:underline break-words"
              >
                {LEGAL_META.licensingEmail}
              </a>
            </div>

            <ol className="space-y-4 text-sm text-[var(--theme-body)] list-decimal ps-5 leading-relaxed">
              {t.licensing.commercialSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>

            <div className="border-t border-[var(--hairline)] pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--theme-muted)] leading-relaxed">
              <span>{t.licensing.commercialDisclaimer}</span>
              <a
                href={`${REPO_URL}/blob/main/COMMERCIAL.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--theme-accent)] hover:underline font-mono-tech shrink-0"
              >
                <span>COMMERCIAL.md</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {/* Tab 4: Copyright & Third-Party Notices (NOTICE + gifenc MIT) */}
        {activeTab === 'notices' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[var(--theme-body)]">{t.licensing.noticesIntro}</p>
              <a
                href={`${REPO_URL}/blob/main/NOTICE`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-mono-tech text-[var(--theme-accent)] hover:underline shrink-0"
              >
                <span>NOTICE</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-5 rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-4">
                <h4 className="text-sm font-semibold text-[var(--theme-ink)]">
                  {t.licensing.thirdPartyTitle}
                </h4>
                <div className="space-y-3 text-xs text-[var(--theme-body)] leading-relaxed">
                  <p>
                    <strong className="text-[var(--theme-ink)] font-mono-tech">gifenc 1.0.3 (MIT)</strong> —{' '}
                    {t.licensing.thirdPartyGifenc}
                  </p>
                  <p>{t.licensing.thirdPartyExternal}</p>
                </div>
                <div className="pt-2 border-t border-[var(--hairline)] text-xs font-mono-tech text-[var(--theme-muted)]">
                  {LEGAL_META.pythonPackageLicense}
                </div>
              </div>

              <div className="lg:col-span-7 rounded-3xl bg-[var(--theme-surface)] border border-[var(--hairline)] soft-surface p-4 sm:p-6 space-y-3">
                <div className="text-xs font-mono-tech text-[var(--theme-muted)]">
                  gifenc.LICENSE.txt · MIT License
                </div>
                <pre className="ltr-isolate overflow-x-auto rounded-2xl bg-[var(--theme-inset)] border border-[var(--hairline)] p-4 font-mono-tech text-[11px] leading-relaxed text-[var(--theme-ink)] whitespace-pre-wrap">
                  {GIFENC_NOTICE_TEXT}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
