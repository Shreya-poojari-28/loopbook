import { useState } from 'react';
import { StitchMarker } from '@/components/art/index.js';
import { Button, Modal } from '@/components/ui/index.js';
import { cn } from '@/utils/cn.js';
import { YarnProgress } from './YarnProgress.jsx';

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

/** Progress, save status and "Start over" above the written pattern. */
export function TrackerBar({ tracker }) {
  const { summary, sync, clear, retry } = tracker;
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
        <span className="text-[15px] font-semibold tabular-nums">
          {summary.done} of {summary.total} rows · {summary.percent}% done
        </span>
        {summary.done > 0 && (
          <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
            Start over
          </Button>
        )}
      </div>
      <YarnProgress {...summary} />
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

/** One pattern row as a toggle: tap to clip a stitch marker on it. `text`: the row text to show. */
export function RowToggle({ row, text, done, disabled, onToggle }) {
  return (
    <button
      type="button"
      aria-pressed={done}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        // Phones: the label above the text, so the text gets the width. Wider: all on one line.
        'group grid min-h-14 w-full grid-cols-[2rem_1fr_auto] items-center gap-x-3 rounded-md px-1.5 py-2.5 text-left text-[16.5px] leading-normal transition sm:grid-cols-[2rem_4rem_1fr_auto]',
        'hover:bg-sunk disabled:cursor-wait',
        done && 'text-muted',
      )}
    >
      <span
        aria-hidden="true"
        className="row-span-2 grid h-10 place-items-center self-center sm:row-span-1"
      >
        {done ? (
          <StitchMarker color="orange" className="h-9" />
        ) : (
          <span className="size-6 rounded-full border-2 border-dashed border-field-line group-hover:border-accent" />
        )}
      </span>
      {/* Spaces keep the accessible name readable; grids ignore them for layout. */}{' '}
      <span className="font-mono text-[14px] text-muted">{row.label}</span>{' '}
      <span
        className={cn(
          'order-last col-span-2 min-w-0 wrap-anywhere sm:order-none sm:col-span-1',
          done && 'line-through decoration-muted/60',
        )}
      >
        {text ?? row.text}
      </span>{' '}
      {row.stitchCount != null ? (
        <span className="font-mono text-[14px] text-muted tabular-nums">
          <span className="sr-only">Stitch count: </span>({row.stitchCount})
        </span>
      ) : (
        <span />
      )}
    </button>
  );
}
