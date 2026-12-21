import { useEffect, useId, useRef } from 'react';
import { cn } from '@/utils/cn.js';

/**
 * Dialog built on the native <dialog>: focus moves in and is kept inside, Esc closes,
 * focus returns to the opener, and the page behind can't be scrolled or clicked.
 * Clicking the dimmed backdrop closes it too, unless `dismissible={false}`
 * (use that while a form is submitting).
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  dismissible = true,
  className,
  children,
}) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.style.overflow = 'hidden';
    } else if (!open && dialog.open) {
      dialog.close();
    }
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open]);

  // Esc fires "cancel"; route it through onClose so the parent stays in charge.
  const handleCancel = (event) => {
    event.preventDefault();
    if (dismissible) onClose?.();
  };

  // A click whose target is the <dialog> itself landed on the backdrop.
  const handleClick = (event) => {
    if (dismissible && event.target === ref.current) onClose?.();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={handleCancel}
      onClick={handleClick}
      onClose={() => open && onClose?.()}
      className={cn(
        'm-auto w-[min(460px,calc(100%-32px))] max-w-none rounded-panel bg-surface p-0 text-ink shadow-pop',
        'backdrop:bg-scrim',
        className,
      )}
    >
      {open && (
        <div className="grid gap-3.5 p-[22px]">
          <div className="flex items-start justify-between gap-4">
            <div className="grid gap-1">
              <h2 id={titleId} className="text-[1.25rem]">
                {title}
              </h2>
              {description && (
                <p id={descId} className="text-sm text-muted">
                  {description}
                </p>
              )}
            </div>
            {dismissible && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-m-1.5 grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-sunk hover:text-ink"
              >
                <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                  <path
                    d="M4 4l8 8M12 4l-8 8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>
          {children}
          {footer && <div className="mt-1 flex flex-wrap justify-end gap-2">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
