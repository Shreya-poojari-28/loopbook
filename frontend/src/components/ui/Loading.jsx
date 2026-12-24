import { WindingBall } from '@/components/art/states.jsx';
import { cn } from '@/utils/cn.js';

/**
 * A ball of yarn being wound while a page or list loads. It fades in after a moment, so quick
 * loads don't flash. `className` sets the height it keeps free. For small inline waits use
 * `Spinner`; where the page's shape is known, use `LoadingShape`.
 */
export function Loading({ label = 'Loading', className = 'min-h-[30vh]' }) {
  return (
    <div role="status" aria-label={label} className={cn('grid place-items-center', className)}>
      <div className="grid animate-appear justify-items-center gap-3 text-[14px] text-muted">
        <WindingBall className="h-14" />
        <span>{label}…</span>
      </div>
    </div>
  );
}
