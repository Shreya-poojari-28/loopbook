import { useCallback, useEffect, useRef, useState } from 'react';
import { PomPoms } from '@/components/art/index.js';
import { yarn } from '@/components/art/yarnColors.js';
import { cn } from '@/utils/cn.js';
import { ToastContext } from './ToastContext.js';

const MAX_TOASTS = 3;
const DURATION = { neutral: 2400, success: 2400, celebrate: 3500, error: 5000 };

const TONES = {
  neutral: 'bg-ink text-bg',
  success: 'bg-accent text-accent-ink',
  celebrate: 'border border-line bg-surface text-ink',
  error: 'bg-bad text-white dark:text-bg',
};

/** Bits of yarn that fly out once behind a celebration, [x, y, colour]. */
const BITS = [
  [-120, -46, 'pink'],
  [-84, -78, 'yellow'],
  [-40, -58, 'mint'],
  [-8, -92, 'lilac'],
  [36, -62, 'orange'],
  [78, -84, 'blue'],
  [118, -44, 'pink'],
];

function Celebration() {
  return (
    <span aria-hidden="true" className="relative -my-1 -ml-2 shrink-0">
      {BITS.map(([x, y, color]) => (
        <span
          key={`${x}${color}`}
          style={{ '--x': `${x}px`, '--y': `${y}px`, backgroundColor: yarn(color) }}
          className="absolute top-1/2 left-1/2 size-2.5 animate-burst rounded-full border border-art-line opacity-0 motion-reduce:hidden"
        />
      ))}
      <PomPoms className="relative h-9" />
    </span>
  );
}

let nextId = 1;

/**
 * Short messages at the bottom of the screen. Both live regions are always in the page,
 * so screen readers announce new messages: errors assertively, the rest politely.
 * `tone: 'celebrate'` adds pom-poms, for something finished like a published design.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message, { tone = 'neutral', duration } = {}) => {
      const id = nextId++;
      setToasts((list) => [...list, { id, message, tone }].slice(-MAX_TOASTS));
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), duration ?? DURATION[tone] ?? DURATION.neutral),
      );
      return id;
    },
    [dismiss],
  );

  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);

  const region = (assertive) => (
    <div
      role={assertive ? 'alert' : 'status'}
      aria-live={assertive ? 'assertive' : 'polite'}
      className="contents"
    >
      {toasts
        .filter((t) => (t.tone === 'error') === assertive)
        .map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex max-w-full animate-toast-in items-center gap-3 rounded-full py-2.5 pr-2 pl-[18px] font-medium shadow-pop',
              TONES[t.tone],
            )}
          >
            {t.tone === 'celebrate' && <Celebration />}
            <span className="min-w-0">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
              className="grid size-6 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100"
            >
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                <path
                  d="M4 4l8 8M12 4l-8 8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        ))}
    </div>
  );

  return (
    <ToastContext value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-[calc(20px+env(safe-area-inset-bottom,0px))] z-50 flex flex-col items-center gap-2">
        {region(false)}
        {region(true)}
      </div>
    </ToastContext>
  );
}
