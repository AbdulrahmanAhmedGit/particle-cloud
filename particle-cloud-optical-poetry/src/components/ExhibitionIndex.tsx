import { ArrowDownRight, ArrowDownLeft, Binary, AudioLines, Blend, Waypoints, BookOpen, ScrollText } from 'lucide-react';
import { getDipolePositions } from '../engine/pureProtocol';
import { PACKET_LOSS_ROWS } from '../data/researchData';
import { useLanguage } from '../i18n/LanguageContext';
import './exhibition-index.css';

const plates = [
  { id: 'anatomy', en: 'Find the pattern', ar: 'العثور على النمط', tone: 'blue' },
  { id: 'contrast', en: 'Light and dark', ar: 'الضوء والظلّ', tone: 'violet', icon: Binary },
  { id: 'temporal', en: 'A message in pieces', ar: 'الرسالة على أجزاء', tone: 'blue', icon: AudioLines },
  { id: 'channel', en: 'When the image blurs', ar: 'عندما تضطرب الصورة', tone: 'sand', icon: Blend },
  { id: 'xor', en: 'Recover a missing piece', ar: 'استعادة جزء مفقود', tone: 'sage', icon: Waypoints },
  { id: 'playground', en: 'Send your message', ar: 'أرسل رسالتك', tone: 'sage' },
  { id: 'evidence', en: 'What the tests found', ar: 'نتائج التجارب', tone: 'sand' },
  { id: 'licensing', en: 'Use Particle Cloud', ar: 'استخدام سحابة الجسيمات', tone: 'violet', icon: ScrollText },
  { id: 'closing', en: 'Closing & further reading', ar: 'الختام ومزيد من القراءة', tone: 'blue', icon: BookOpen },
] as const;
const dipoles = getDipolePositions();

export function ExhibitionIndex() {
  const { locale, dir } = useLanguage();
  const Arrow = dir === 'rtl' ? ArrowDownLeft : ArrowDownRight;
  const chapter = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en', { minimumIntegerDigits: 2 });
  const mark = `${import.meta.env.BASE_URL}particle-mark.svg`;

  return (
    <nav id="exhibition-index" className="exhibition-index" aria-labelledby="exhibition-index-title">
      <h2 id="exhibition-index-title" className="font-display">{locale === 'ar' ? 'دليل المعرض' : 'Exhibition index'}</h2>
      <ol className="exhibition-plates" role="list">
        {plates.map((plate, index) => (
          <li key={plate.id}>
            <a className={`exhibition-plate plate-${plate.tone}`} href={`#${plate.id}`}>
              <span className="exhibition-chapter" aria-hidden="true">{chapter.format(index + 1)}</span>
              <strong className="font-display">{plate[locale]}</strong>
              <Arrow className="exhibition-arrow" size={16} aria-hidden="true" />
              {plate.id === 'anatomy' && (
                <svg className="exhibition-etching" viewBox="-150 -150 300 300" aria-hidden="true">
                  {dipoles.map(({ index, x, y, dx, dy, role }) => (
                    <path key={index} d={`M${x - dx},${y - dy} L${x + dx},${y + dy}`}
                      stroke="currentColor" strokeWidth={role === 'pilot' ? 5 : 2} strokeLinecap="round" />
                  ))}
                </svg>
              )}
              {plate.id === 'evidence' && (
                <svg className="exhibition-etching" viewBox="0 0 144 83" aria-hidden="true">
                  {PACKET_LOSS_ROWS.map(({ p95S }, i) => (
                    <rect key={i} x={i * 6} y={83 - p95S * 2} width="4" height={p95S * 2} fill="currentColor" />
                  ))}
                </svg>
              )}
              {'icon' in plate && (
                <plate.icon className="exhibition-etching" strokeWidth={0.8} aria-hidden="true" />
              )}
              {plate.id === 'playground' && <img className="exhibition-etching" src={mark} alt="" />}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
