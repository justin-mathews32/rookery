import { ExternalLink, Play } from 'lucide-react';
import { useState } from 'react';
import type { GothamVideo } from '@/data/types';
import { embedUrl, isVideoId, watchUrl } from '@/lib/videos';

/**
 * Thumbnail card. The player (youtube-nocookie iframe) loads only after a click, so nothing is
 * requested from YouTube's player until you ask for it. In cross-origin-isolated dev mode,
 * iframes are blocked by the browser, so only the "Open on YouTube" link is offered.
 */
export function VideoCard({ video }: { video: GothamVideo }) {
  const [playing, setPlaying] = useState(false);
  if (!isVideoId(video.id)) return null;
  const isolated = typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated;
  return (
    <article className="overflow-hidden rounded-xl bg-panel-2" data-testid="video-card">
      <div className="relative aspect-video bg-black">
        {playing ? (
          <iframe
            src={embedUrl(video.id)}
            title={video.title}
            className="absolute inset-0 h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <>
            <img src={video.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />
            {!isolated && (
              <button
                onClick={() => setPlaying(true)}
                aria-label={`Play video: ${video.title}`}
                className="absolute inset-0 flex items-center justify-center bg-black/30 transition hover:bg-black/10"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-card">
                  <Play size={26} fill="currentColor" />
                </span>
              </button>
            )}
          </>
        )}
      </div>
      <div className="p-3">
        <h4 className="line-clamp-2 text-sm font-bold leading-snug">{video.title}</h4>
        <div className="mt-1 flex items-center justify-between text-xs text-muted">
          <span>{new Date(video.publishedAt).toLocaleDateString()}</span>
          <a href={watchUrl(video.id)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">
            <ExternalLink size={12} /> Open on YouTube
          </a>
        </div>
      </div>
    </article>
  );
}
