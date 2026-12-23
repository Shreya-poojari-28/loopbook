/**
 * The API runs on a free server that sleeps when nobody uses it. Waking it takes up to a
 * minute: requests are slow, and the first ones can fail (a gateway error, or a page without
 * CORS headers that the browser reports as a network error). This tracks requests that are
 * taking long so the app can say what's going on, and how often a read is tried again.
 */

/** A request still waiting after this long shows the "Waking up the server" notice. */
export const SLOW_AFTER_MS = 3000;

/** Pauses between tries of a read while the server starts: about a minute in all. */
export const DEFAULT_RETRY_DELAYS = [2000, 4000, 8000, 15_000, 15_000, 15_000];

let retryDelays = DEFAULT_RETRY_DELAYS;
let slow = 0;
const listeners = new Set();

export const getRetryDelays = () => retryDelays;

/** Tests turn retries off (or make them instant). */
export function setRetryDelays(delays) {
  retryDelays = delays;
}

const emit = () => listeners.forEach((fn) => fn());

/** For useSyncExternalStore. */
export function subscribeSlow(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const isSlow = () => slow > 0;

/** Runs one request (with its retries), counting it as slow once it passes SLOW_AFTER_MS. */
export async function trackSlow(run) {
  let counted = false;
  const timer = setTimeout(() => {
    counted = true;
    slow += 1;
    emit();
  }, SLOW_AFTER_MS);
  try {
    return await run();
  } finally {
    clearTimeout(timer);
    if (counted) {
      slow -= 1;
      emit();
    }
  }
}

const GATEWAY = [502, 503, 504];

/**
 * A failure that a waking server gives: no answer at all, or a gateway error (often an HTML
 * page, which arrives as a PARSING_ERROR with the real status in originalStatus).
 */
export function isWakeFailure(error) {
  if (!error) return false;
  if (error.status === 'FETCH_ERROR') return true;
  if (error.status === 'PARSING_ERROR') return GATEWAY.includes(error.originalStatus);
  return GATEWAY.includes(error.status);
}

/** Waits `ms`, or less if the request is cancelled. */
export function pause(ms, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

/** Resets the counter between tests. */
export function resetServerWake() {
  slow = 0;
  emit();
}
