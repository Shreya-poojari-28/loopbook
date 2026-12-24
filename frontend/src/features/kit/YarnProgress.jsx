import { Art } from '@/components/art/Art.jsx';
import { yarn } from '@/components/art/yarnColors.js';

const BALL = 40;

/** Rows done, as a ball of yarn that gets smaller while the strip behind it grows. */
export function YarnProgress({ done, total, percent }) {
  const part = total ? done / total : 0;
  const finished = total > 0 && done === total;
  // The ball rolls along the track; the strip ends under it, and fills the track once done.
  const reach = `calc((100% - ${BALL}px) * ${part})`;
  return (
    <div
      role="progressbar"
      aria-label="Rows done"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={`${done} of ${total} rows done`}
      className="relative h-10"
    >
      <span className="absolute inset-x-0 bottom-2 border-t-2 border-dashed border-stitch" />
      <span
        style={{
          width: finished ? '100%' : `calc(${reach} + ${done ? BALL / 2 : 0}px)`,
          backgroundColor: yarn('pink'),
        }}
        className="absolute bottom-0 left-0 grid h-5 overflow-hidden rounded-md transition-[width] duration-300"
      >
        {/* Two rows of chain stitches, worked into the strip. */}
        <span className="h-3 self-center bg-yarn-ink opacity-45 mask-chain" />
      </span>
      {!finished && (
        <span
          style={{ left: reach, width: BALL }}
          className="absolute bottom-0 transition-[left] duration-300"
        >
          {/* Smaller from the bottom, so it stays on the strip; rolling from the middle. */}
          <span
            style={{ transform: `scale(${1 - part * 0.55})` }}
            className="block origin-bottom transition-transform duration-300"
          >
            <span
              style={{ transform: `rotate(${Math.round(percent * 7.2)}deg)` }}
              className="block transition-transform duration-300"
            >
              <Art viewBox="0 0 40 40" className="size-10">
                <circle cx="20" cy="20" r="18.5" fill={yarn('pink')} />
                <path
                  d="M4 14C12 6 23 4 33 8M2.5 21C11 11 24 8 36 13M6 30C13 19 25 15 38 18.5M14 36.5c5-9 13-13 23-13"
                  strokeWidth="1.5"
                  opacity=".55"
                />
              </Art>
            </span>
          </span>
        </span>
      )}
    </div>
  );
}
