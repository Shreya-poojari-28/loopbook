import { cn } from '@/utils/cn.js';

/** A grey placeholder block for content that's loading. Size it with `className`. */
export function Skeleton({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('block animate-pulse rounded bg-sunk motion-reduce:animate-none', className)}
    />
  );
}

/**
 * Wraps a page-shaped set of skeletons. Screen readers hear `label` once ("Loading the
 * design"); the blocks themselves are hidden from them.
 */
export function LoadingShape({ label, className, children }) {
  return (
    <div role="status" aria-label={label} aria-busy="true" className={className}>
      {children}
    </div>
  );
}

/** Placeholder rows shaped like the inbox and "My designs" cards: a thumbnail and lines. */
export function CardRowsSkeleton({ label, rows = 3 }) {
  return (
    <LoadingShape label={label} className="grid gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="grid grid-cols-[64px_1fr] gap-3 rounded-panel border border-line bg-surface p-4"
        >
          <Skeleton className="size-16 rounded-md" />
          <span className="grid content-start gap-2 pt-1">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
            <Skeleton className="h-3 w-1/4" />
          </span>
        </div>
      ))}
    </LoadingShape>
  );
}
