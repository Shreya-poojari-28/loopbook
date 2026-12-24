import { yarn } from '@/components/art/yarnColors.js';

/** Rows of crochet coming undone, where a card was. Not shown at all with reduced motion. */
export function Unravelling() {
  return (
    <li
      aria-hidden="true"
      className="grid min-h-60 place-items-center rounded-card border-[1.5px] border-dashed border-stitch p-6 motion-reduce:hidden"
    >
      <svg viewBox="0 0 160 120" fill="none" className="w-full max-w-48">
        <path
          d="M8 12c12-10 24 10 36 0s24 10 36 0 24 10 36 0 24 10 36 0c8 12 4 24-4 24-12 10-24-10-36 0s-24-10-36 0-24-10-36 0-24-10-32 0c-8 6-6 24 4 24 12 10 24-10 36 0s24-10 36 0 24-10 36 0 24-10 32 0c8 8 4 24-4 24-12 10-24-10-36 0s-24-10-36 0-24-10-36 0-20-10-32 0"
          pathLength="1"
          stroke={yarn('pink')}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="1 1.2"
          className="animate-unravel"
        />
      </svg>
    </li>
  );
}
