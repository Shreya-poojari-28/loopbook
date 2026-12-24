import { useSyncExternalStore } from 'react';
import { Spinner } from '@/components/ui/index.js';
import { isSlow, subscribeSlow } from '@/app/serverWake.js';

/**
 * Shown while any request is taking long: the free server is most likely waking up.
 * Just under the app bar (AppLayout puts it there), gone as soon as the answers arrive.
 */
export function ServerWakeNotice() {
  const slow = useSyncExternalStore(subscribeSlow, isSlow, () => false);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 top-full mt-5 flex justify-center px-4"
    >
      {slow && (
        <div className="pointer-events-auto flex max-w-md items-start gap-3 rounded-panel border border-line bg-surface px-4 py-3 shadow-lg">
          <Spinner className="mt-0.5 size-4 shrink-0 text-accent" />
          <span className="grid gap-0.5 text-[13.5px]">
            <b className="text-ink">Waking up the server…</b>
            <span className="text-muted">
              It sleeps when nobody’s using it, so the first visit can take up to a minute.
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
