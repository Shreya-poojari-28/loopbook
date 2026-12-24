import { useEffect, useRef, useState } from 'react';
import { YARN_COLORS } from '@/components/art/index.js';
import { yarn } from '@/components/art/yarnColors.js';
import { cn } from '@/utils/cn.js';
import { imageSrcSet, imageUrl } from '@/utils/cloudinary.js';

const arrow =
  'absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink shadow-pop hover:bg-surface disabled:hidden';

/** The photo is sewn on, like the cards in the library. */
const FRAME = 'stitched rounded-card border border-line bg-surface p-2.5';

/**
 * Design photos: swipe or scroll on touch screens (scroll snapping), arrows and thumbnails
 * (little granny squares)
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
    return (
      <div aria-hidden="true" className={FRAME}>
        <div className="aspect-square rounded-md bg-sunk" />
      </div>
    );
  }

  return (
    <div
      role={count > 1 ? 'region' : undefined}
      aria-roledescription={count > 1 ? 'carousel' : undefined}
      aria-label={count > 1 ? `Photos of ${title}` : undefined}
      className="grid gap-3"
    >
      <div className={FRAME}>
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
          className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto rounded-md bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
                sizes="(min-width: 1120px) 500px, (min-width: 768px) 45vw, 92vw"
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
              className={cn(arrow, 'left-5')}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next photo"
              className={cn(arrow, 'right-5')}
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
        <div className="grid grid-cols-[repeat(auto-fill,minmax(48px,52px))] gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(64px,88px))]">
          {images.map((img, i) => (
            <button
              key={img.publicId ?? img.url}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              style={{ backgroundColor: yarn(YARN_COLORS[i % YARN_COLORS.length]) }}
              className={cn(
                'rounded-md border-2 border-dashed border-white/80 p-1 outline-offset-2 transition-transform motion-safe:hover:-rotate-2 sm:p-1.5',
                i === index && 'ring-3 ring-accent',
              )}
            >
              <img
                src={imageUrl(img.url, { width: 160, height: 160 })}
                alt=""
                width="80"
                height="80"
                loading="lazy"
                className="aspect-square w-full rounded-sm bg-sunk object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
