import { cn } from '@/utils/cn.js';
import { formatTime } from '@/utils/time.js';
import { indexAt } from './useVideoSync.js';
import { embedUrl } from './youtube.js';

/**
 * YouTube tutorial with its chapters. Picking a chapter jumps the player there (see
 * useVideoSync); the chapter playing is marked while the video plays.
 */
export function VideoPlayer({ video, title, credit, sync }) {
  const { attach, time, start, seek } = sync;
  const chapters = video.chapters ?? [];
  const current = indexAt(
    chapters.map((c) => c.seconds),
    time,
  );
  const src = embedUrl(video.youtubeId, {
    start: start ?? 0,
    autoplay: start != null,
    origin: window.location.origin,
  });

  return (
    <section aria-labelledby="video" className="grid gap-3">
      <h2 id="video" className="sr-only">
        Video tutorial
      </h2>
      <div className="aspect-video overflow-hidden rounded-panel border-4 border-surface bg-[#141118]">
        <iframe
          // Only changes when the player API couldn't load and the video restarts elsewhere.
          key={src}
          ref={attach}
          src={src}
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
                  aria-current={current === i ? 'true' : undefined}
                  onClick={() => seek(c.seconds)}
                  className={cn(
                    'flex w-full gap-3 rounded-md px-2 py-2.5 text-left text-[15px] hover:bg-sunk',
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
