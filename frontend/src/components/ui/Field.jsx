import { useId } from 'react';
import { cn } from '@/utils/cn.js';

/**
 * Label + control + hint + error, wired up for screen readers.
 * `children(controlProps)` renders the control with the right id and aria attributes.
 */
export function Field({ label, hint, error, required, optional, className, children }) {
  const id = useId();
  // The error replaces the hint while it shows (they usually say the same thing).
  const showHint = hint && !error;
  const hintId = showHint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={cn('grid gap-[5px] text-[13.5px] font-medium', className)}>
      <label htmlFor={id} className="flex items-baseline gap-1.5">
        {label}
        {required && (
          <span aria-hidden="true" className="text-bad">
            *
          </span>
        )}
        {optional && <span className="text-muted text-[12.5px] font-normal">(optional)</span>}
      </label>
      {children({
        id,
        required,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [errorId, hintId].filter(Boolean).join(' ') || undefined,
      })}
      {showHint && (
        <p id={hintId} className="text-muted text-[12.5px] font-normal">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-bad text-[12.5px] font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
