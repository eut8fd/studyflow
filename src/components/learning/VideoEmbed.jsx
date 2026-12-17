import { CirclePlay, ExternalLink } from 'lucide-react';
import { videoEmbed } from '../../utils/content.js';

// Видео урока: YouTube и Vimeo — встроенным плеером, остальное — ссылкой
export function VideoEmbed({ url, title }) {
  const v = videoEmbed(url);
  if (!v) return null;
  if (!v.src) {
    return (
      <a className="video-link" href={v.url} target="_blank" rel="noreferrer noopener">
        <CirclePlay size={20} aria-hidden />
        <span>
          <strong>Смотреть видео к уроку</strong>
          <span className="muted">{new URL(v.url).hostname}</span>
        </span>
        <ExternalLink size={15} aria-hidden />
      </a>
    );
  }
  return (
    <div className="video">
      <iframe
        src={v.src}
        title={`Видео: ${title}`}
        loading="lazy"
        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
