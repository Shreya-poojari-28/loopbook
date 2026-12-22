import { useState } from 'react';
import { Button, Modal } from '@/components/ui/index.js';
import { cn } from '@/utils/cn.js';

const MESSAGES = {
  local: 'Ticks are saved on this device.',
  loading: 'Loading your saved rows…',
  'load-failed': 'Couldn’t load your saved rows.',
  saving: 'Saving…',
  saved: 'Saved to your account.',
  failed: 'Couldn’t save to your account. Your ticks are kept on this device.',
  closed: 'This order is closed, so new ticks are only kept on this device.',
  unavailable: 'This isn’t one of your orders, so ticks are only kept on this device.',
};

/** Progress bar, save status and "Start over" above the written pattern. */
export function TrackerBar({ tracker }) {
  const { summary, sync, clear, retry } = tracker;
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
        <span className="font-mono tabular-nums">
          {summary.done} of {summary.total} rows · {summary.percent}% done
        </span>
        {summary.done > 0 && (
          <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
            Start over
          </Button>
        )}
      </div>
      <div
        role="progressbar"
        aria-label="Rows done"
        aria-valuemin={0}
        aria-valuemax={summary.total}
        aria-valuenow={summary.done}
        aria-valuetext={`${summary.done} of ${summary.total} rows done`}
        className="h-2 overflow-hidden rounded-full bg-sunk"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${summary.percent}%` }}
        />
      </div>
      <p
        role="status"
        className={cn(
          'flex flex-wrap items-center gap-2 text-[12.5px]',
          sync === 'failed' || sync === 'load-failed' ? 'text-bad' : 'text-muted',
        )}
      >
        {MESSAGES[sync]}
        {(sync === 'failed' || sync === 'load-failed') && (
          <Button size="sm" onClick={retry}>
            Try again
          </Button>
        )}
      </p>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Start over?"
        description="All ticks for this pattern are cleared."
        footer={
          <>
            <Button onClick={() => setConfirming(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                clear();
                setConfirming(false);
              }}
            >
              Clear ticks
            </Button>
          </>
        }
      />
    </div>
  );
}

/** One pattern row as a toggle: tap to tick it off. `text`: the row text to show. */
export function RowToggle({ row, text, done, disabled, onToggle }) {
  return (
    <button
      type="button"
      aria-pressed={done}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        'grid w-full grid-cols-[1.5rem_4.5rem_1fr_auto] items-start gap-3 rounded-md px-1.5 py-2 text-left text-[14.5px] transition',
        'hover:bg-sunk disabled:cursor-wait',
        done && 'text-muted',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 grid size-5 place-items-center rounded border text-[12px] font-bold',
          done ? 'border-accent bg-accent text-accent-ink' : 'border-field-line',
        )}
      >
        {done ? '✓' : ''}
      </span>
      {/* Spaces keep the accessible name readable; grids ignore them for layout. */}{' '}
      <span className="font-mono text-[13px] text-muted">{row.label}</span>{' '}
      <span className={cn(done && 'line-through decoration-muted/60')}>{text ?? row.text}</span>{' '}
      {row.stitchCount != null ? (
        <span className="font-mono text-[13px] text-muted tabular-nums">
          <span className="sr-only">Stitch count: </span>({row.stitchCount})
        </span>
      ) : (
        <span />
      )}
    </button>
  );
}
