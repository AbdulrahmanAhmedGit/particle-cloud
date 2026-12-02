import type { ReactNode } from 'react';
import { ArrowDown } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const chapters = {
  signal: { links: ['anatomy', 'contrast', 'temporal'] },
  recovery: { links: ['channel', 'xor'] },
  records: { links: ['evidence', 'video', 'licensing'] },
} as const;

export function ExhibitChapter({ chapter, children }: {
  chapter: keyof typeof chapters;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  const headingId = `chapter-${chapter}-title`;
  return (
    <section className={`exhibit-chapter exhibit-chapter--${chapter}`} aria-labelledby={headingId}>
      <div className="chapter-layout">
        <div className="chapter-heading">
          <h2 className="font-display" id={headingId}>{t.chapters[chapter]}</h2>
          <nav aria-labelledby={headingId}>
            {chapters[chapter].links.map((link) => (
              <a key={link} href={`#${link}`}>
                {t[link].title}
                <ArrowDown size={13} aria-hidden="true" />
              </a>
            ))}
          </nav>
        </div>
        <div className="chapter-scenes">{children}</div>
      </div>
    </section>
  );
}
