import { cn } from '@/utils/cn.js';

/**
 * Frame for every drawing: our own line style (round, slightly thick, in --art-line).
 * Decorative by default, so screen readers skip it. Pass `label` only when the drawing says
 * something the text next to it doesn't. Size it with `className` (e.g. "h-24"); it keeps its shape.
 */
export function Art({ viewBox, label, className, children }) {
  return (
    <svg
      viewBox={viewBox}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fill="none"
      stroke="var(--art-line)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('block shrink-0', className)}
    >
      {children}
    </svg>
  );
}
