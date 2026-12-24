import { useEffect, useRef } from 'react';
import { useSlowHint } from './useSlowHint.js';

/** The card both password pages (forgot, reset) are shown in. */
export function PasswordCard({ children }) {
  return (
    <section className="stitched mx-auto mt-2 max-w-[440px] rounded-panel border border-line bg-surface p-6 sm:p-8">
      {children}
    </section>
  );
}

/**
 * Takes the place of a form once there is nothing more to fill in. The heading gets the focus,
 * so screen readers read the result and the keyboard doesn't start again from the top. `drawing`
 * shows what happened, above the heading.
 */
export function PasswordResult({ title, drawing, children }) {
  const heading = useRef(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="grid gap-4">
      {drawing}
      <h1 ref={heading} tabIndex={-1} className="text-[1.45rem] outline-none">
        {title}
      </h1>
      {children}
    </div>
  );
}

export function SlowNote({ busy }) {
  const slow = useSlowHint(busy);
  if (!slow) return null;
  return (
    <p role="status" className="-mt-2 text-center text-[12.5px] text-muted">
      Waking up the server, this can take up to a minute…
    </p>
  );
}
