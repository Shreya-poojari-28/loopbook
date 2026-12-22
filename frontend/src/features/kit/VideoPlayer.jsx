import { useState } from 'react';
import { cn } from '@/utils/cn.js';
import { formatTime } from '@/utils/time.js';
import { embedUrl } from './youtube.js';

/**
 * YouTube tutorial with its chapters. Picking a chapter reloads the player at that time
 * and starts it (the IFrame Player API, for seeking without a reload, is FE-16).
 */
export function VideoPlayer({ video, title, credit }) {
  const chapters = video.chapters ?? [];
  const [current, setCurrent] = useState(null); // index of the chosen chapter
  const start = current === null ? 0 : chapters[current].seconds;

  return (
    <section aria-labelledby="video" className="grid gap-3">
      <h2 id="video" className="sr-only">
        Video tutorial
      </h2>
      <div className="aspect-video overflow-hidden rounded-card bg-[#141118]">
        <iframe
          key={start}
          src={embedUrl(video.youtubeId, { start, autoplay: current !== null })}
          title={`Video tutorial: ${title}`}
          className="size-full"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      {credit?.name && (
        <p className="text-[13px] text-muted">
          Video by{' '}
          {credit.url ? (
            <a href={credit.url} target="_blank" rel="noopener noreferrer">
              {credit.name}
            </a>
          ) : (
            credit.name
          )}
        </p>
      )}
      {chapters.length > 0 && (
        <nav aria-label="Video chapters">
          <ol className="grid gap-0.5">
            {chapters.map((c, i) => (
              <li key={`${c.seconds}-${c.label}`}>
                <button
                  type="button"
                  aria-pressed={current === i}
                  onClick={() => setCurrent(i)}
                  className={cn(
                    'flex w-full gap-3 rounded-md px-2 py-1.5 text-left text-[14.5px] hover:bg-sunk',
                    current === i && 'bg-sunk font-semibold',
                  )}
                >
                  <span className="w-14 shrink-0 font-mono text-accent tabular-nums">
                    {formatTime(c.seconds)}
                  </span>{' '}
                  <span>{c.label}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}
    </section>
  );
}
