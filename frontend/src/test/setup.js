import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';
import { resetServerWake, setRetryDelays } from '@/app/serverWake.js';

// No waiting between tries in tests; tests that need retries set their own delays.
setRetryDelays([]);

afterEach(() => {
  cleanup();
  setRetryDelays([]);
  resetServerWake();
  // Saved ticks, theme and session hints must not leak into the next test.
  if (typeof localStorage !== 'undefined') localStorage.clear();
});

// Lazy pages load their chunks on first use, which can take over a second when every
// test file runs at once.
configure({ asyncUtilTimeout: 3000 });

// jsdom doesn't lay pages out, so it has no scrolling methods.
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

// jsdom has <dialog> but not its modal methods.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

// Object URLs for photo previews: jsdom has none, and the one Vitest adds can't read jsdom files.
if (typeof document !== 'undefined') {
  let n = 0;
  URL.createObjectURL = () => `blob:test/${(n += 1)}`;
  URL.revokeObjectURL = () => {};
}
