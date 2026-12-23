import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn.js';
import { imageSrcSet, imageUrl } from '@/utils/cloudinary.js';

const arrow =
  'absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink shadow-pop hover:bg-surface disabled:hidden';

/**
 * Design photos: swipe or scroll on touch screens (scroll snapping), arrows and thumbnails
 * elsewhere, Left/Right keys when focused. One image shows without any controls.
 */
export function ImageCarousel({ images, title }) {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);
  const count = images.length;

  // Follow swipes: the slide mostly in view is the current one.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || count < 2 || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setIndex(Number(e.target.dataset.index));
        }
      },
      { root: track, threshold: 0.6 },
    );
    track.querySelectorAll('[data-index]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [count]);

  const go = (i) => {
    const next = (i + count) % count;
    setIndex(next);
    const track = trackRef.current;
    track?.scrollTo?.({ left: next * track.clientWidth, behavior: 'smooth' });
  };

  if (count === 0) {
    return <div className="aspect-square rounded-card bg-sunk" aria-hidden="true" />;
  }

  return (
    <div
      role={count > 1 ? 'region' : undefined}
      aria-roledescription={count > 1 ? 'carousel' : undefined}
      aria-label={count > 1 ? `Photos of ${title}` : undefined}
      className="grid gap-3"
    >
      <div className="relative">
        {/* Slides are groups ("1 of 3"), so the track is a plain box, not a list. */}
        <div
          ref={trackRef}
          tabIndex={count > 1 ? 0 : undefined}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') go(index + 1);
            else if (e.key === 'ArrowLeft') go(index - 1);
            else return;
            e.preventDefault();
          }}
          className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto rounded-card bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {images.map((img, i) => (
            <div
              key={img.publicId ?? img.url}
              data-index={i}
              role={count > 1 ? 'group' : undefined}
              aria-roledescription={count > 1 ? 'slide' : undefined}
              aria-label={count > 1 ? `${i + 1} of ${count}` : undefined}
              className="w-full shrink-0 snap-center"
            >
              <img
                src={imageUrl(img.url, { width: 800, height: 800 })}
                srcSet={imageSrcSet(img.url, [400, 600, 800, 1200], 1)}
                sizes="(min-width: 768px) 520px, 92vw"
                alt={img.alt ?? ''}
                width="800"
                height="800"
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : undefined}
                className="aspect-square w-full object-cover"
              />
            </div>
          ))}
        </div>
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous photo"
              className={cn(arrow, 'left-3')}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next photo"
              className={cn(arrow, 'right-3')}
            >
              <span aria-hidden="true">→</span>
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <p aria-live="polite" className="sr-only">{`Photo ${index + 1} of ${count}`}</p>
      )}
      {count > 1 && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,88px))] gap-2">
          {images.map((img, i) => (
            <button
              key={img.publicId ?? img.url}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              className={cn(
                'overflow-hidden rounded-md border-2',
                i === index ? 'border-accent' : 'border-transparent opacity-75 hover:opacity-100',
              )}
            >
              <img
                src={imageUrl(img.url, { width: 160, height: 160 })}
                alt=""
                width="80"
                height="80"
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
