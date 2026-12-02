import { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import './scene-video.css';

const videoId = 'FN7YlzYSibo';
const watchUrl = `https://youtu.be/${videoId}`;

export function SceneVideo() {
  const { t, locale } = useLanguage();
  const [started, setStarted] = useState(false);

  return (
    <section id="video" aria-labelledby="video-title">
      <div className="video-section">
        <div className="video-heading">
          <h3 id="video-title" className="font-display">{t.video.title}</h3>
          <a className="video-external" href={watchUrl} target="_blank" rel="noopener noreferrer">
            {t.video.watchOnYouTube}
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        </div>

        <div className="video-frame">
          {started ? (
            <iframe
              ref={(frame) => { frame?.focus({ preventScroll: true }); }}
              src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&hl=${locale}`}
              title={t.video.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <button type="button" className="video-cover" onClick={() => setStarted(true)}>
              <img src={`${import.meta.env.BASE_URL}graphics/particle-cloud-video.webp`}
                width="1100" height="619" loading="lazy" decoding="async" alt="" />
              <span className="video-play">
                <Play size={22} fill="currentColor" aria-hidden="true" />
                {t.video.play}
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
