import { DroppedStitch } from '@/components/art/states.jsx';
import { Button } from './Button.jsx';

/**
 * "Couldn't load" box (a dropped stitch) with a Try again button, for a page or list whose data
 * failed to load. Shows the API's message (friendly by design) or `fallback`.
 */
export function LoadError({ error, onRetry, fallback = 'Couldn’t load this. Try again.' }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-panel border border-bad/30 bg-bad-soft px-4 py-3.5"
    >
      <DroppedStitch className="h-14" />
      <p className="min-w-[12rem] flex-1 text-[14.5px] font-medium text-bad">
        {error?.message ?? fallback}
      </p>
      {onRetry && (
        <Button size="sm" onClick={() => onRetry()}>
          Try again
        </Button>
      )}
    </div>
  );
}
