import { ArrowDown, MessageCircle, Orbit, ScanLine } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const stageIcons = [MessageCircle, Orbit, ScanLine];

export function ProjectOverview() {
  const { t } = useLanguage();
  return (
    <section id="overview" className="project-overview" aria-labelledby="overview-title">
      <div className="overview-layout">
        <div className="overview-copy">
          <h2 id="overview-title" className="font-display">{t.overview.title}</h2>
          <p>{t.overview.description}</p>
          <a href="#exhibition-index" className="overview-link">
            {t.overview.follow} <ArrowDown size={16} aria-hidden="true" />
          </a>
        </div>
        <ol className="overview-steps" role="list">
          {t.overview.steps.map((step, index) => {
            const Icon = stageIcons[index];
            return (
              <li key={step.title}>
                <Icon className="overview-stage-icon" size={22} strokeWidth={1.65} aria-hidden="true" />
                <div>
                  <strong>{step.title}</strong>
                  <span>{step.description}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
