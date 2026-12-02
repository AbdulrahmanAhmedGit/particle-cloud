import React from 'react';
import { ArrowUpRight, ArrowUpLeft } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { REPO_URL } from '../data/legalData';

export const SceneClosing: React.FC = () => {
  const { t, dir } = useLanguage();
  const ArrowIcon = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;

  return (
    <footer id="closing" className="closing-field scroll-mt-14">
      <div className="closing-layout">
        <div className="closing-content">
          <div className="space-y-5 sm:space-y-6">
            <h2 className="font-display">
              {t.closing.headline}
            </h2>
            <p className="max-w-[44ch] text-base text-[var(--theme-body)] leading-relaxed">{t.closing.body}</p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 sm:gap-x-8 sm:gap-y-3 pt-4 border-t border-[var(--hairline)] text-sm font-medium">
              <a
                href={`${import.meta.env.BASE_URL}paper/particle-cloud.pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--theme-ink)] hover:text-[var(--theme-accent)]"
              >
                <span>{t.closing.links.paper}</span>
                <ArrowIcon size={14} aria-hidden="true" />
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--theme-ink)] hover:text-[var(--theme-accent)]"
              >
                <span>{t.closing.links.repo}</span>
                <ArrowIcon size={14} aria-hidden="true" />
              </a>
              <a
                href="#playground"
                className="inline-flex items-center gap-1 text-[var(--theme-ink)] hover:text-[var(--theme-accent)]"
              >
                <span>{t.closing.links.playground}</span>
                <ArrowIcon size={14} aria-hidden="true" />
              </a>
              <a
                href="#licensing"
                className="inline-flex items-center gap-1 text-[var(--theme-ink)] hover:text-[var(--theme-accent)]"
              >
                <span>{t.closing.links.licensing}</span>
                <ArrowIcon size={14} aria-hidden="true" />
              </a>
            </div>
          </div>

        </div>

        <div className="border-t border-[var(--hairline)] pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--theme-muted)]">
          <span>{t.closing.footerNote}</span>
          <a href="#licensing" className="hover:text-[var(--theme-ink)] underline underline-offset-4">
            {t.licensing.tabs.notices}
          </a>
        </div>
      </div>
    </footer>
  );
};
