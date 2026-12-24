import { useId } from 'react';
import { cn } from '@/utils/cn.js';

/** A repeating strip as wide as its container. */
function Strip({ width, height, className, children }) {
  const id = useId();
  return (
    <svg aria-hidden="true" height={height} className={cn('block w-full', className)}>
      <defs>
        <pattern id={id} width={width} height={height} patternUnits="userSpaceOnUse">
          {children}
        </pattern>
      </defs>
      <rect width="100%" height={height} fill={`url(#${id})`} />
    </svg>
  );
}

/** A row of chain stitches between two parts of a page. Colour it with `text-…`. */
export function ChainDivider({ className = 'text-stitch' }) {
  return (
    <Strip width={18} height={12} className={className}>
      <path
        d="M1 6C4 1 11 1 15 5.2q1 .8 0 1.6C11 11 4 11 1 6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </Strip>
  );
}

/**
 * A crocheted shell border hanging from the edge above it. Give it that part's colour
 * (e.g. `text-surface` under a white bar); `flip` turns it to stand on the part below.
 */
export function ScallopEdge({ flip = false, className = 'text-surface' }) {
  return (
    <Strip width={24} height={12} className={cn(flip ? '-mb-px rotate-180' : '-mt-px', className)}>
      <path d="M0 0h24c0 16-24 16-24 0Z" fill="currentColor" />
      <circle cx="12" cy="6" r="1.6" fill="var(--stitch)" />
    </Strip>
  );
}

const LABEL_TONES = {
  butter: 'bg-butter',
  blush: 'bg-blush',
  mint: 'bg-accent-soft',
  sky: 'bg-sky',
};

/** The paper tag on a ball of yarn: for prices and other short facts. */
export function YarnLabel({ tone = 'butter', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-l-2xl rounded-r-sm border border-stitch py-1 pr-3 pl-2.5 font-display font-semibold whitespace-nowrap text-ink tabular-nums',
        LABEL_TONES[tone],
        className,
      )}
    >
      <span aria-hidden="true" className="size-2 rounded-full border border-stitch bg-bg" />
      {children}
    </span>
  );
}
