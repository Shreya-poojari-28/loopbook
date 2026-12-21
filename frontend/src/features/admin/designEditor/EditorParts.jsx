import { useId } from 'react';
import { get, useFormContext } from 'react-hook-form';
import { controlClass } from '@/components/ui/fieldStyles.js';
import { cn } from '@/utils/cn.js';

/** A titled block of the editor form. */
export function Panel({ title, description, actions, children, className }) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn('grid gap-4 rounded-card border border-line bg-surface p-4 sm:p-5', className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-0.5">
          <h2 id={id} className="text-[1.05rem]">
            {title}
          </h2>
          {description && <p className="text-[13.5px] text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

/** The error message for a field path, if any. */
function useFieldError(name) {
  const {
    formState: { errors },
  } = useFormContext();
  return get(errors, name)?.message;
}

/**
 * A compact input for list rows: the label is for screen readers (the column heading shows it),
 * the error shows under the input.
 */
export function MiniField({ name, label, className, inputClassName, ...props }) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  const errorId = useId();
  return (
    <div className={cn('grid min-w-0 content-start gap-1', className)}>
      <input
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(controlClass, 'px-2.5 py-[7px] text-[14.5px]', inputClassName)}
        {...register(name)}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-[12.5px] font-medium text-bad">
          {error}
        </p>
      )}
    </div>
  );
}

/** Square text button for row actions (remove, move). */
export function RowButton({ label, children, className, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'grid size-[34px] shrink-0 place-items-center rounded-md text-[15px] text-muted transition hover:bg-sunk hover:text-ink disabled:pointer-events-none disabled:opacity-35',
        className,
      )}
      {...props}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

/**
 * An error for a whole list (e.g. "Add at least one photo"). React Hook Form keeps it at
 * `name.root` once the list has rows with fields of their own.
 */
export function GroupError({ name }) {
  const {
    formState: { errors },
  } = useFormContext();
  const message = get(errors, name)?.message ?? get(errors, `${name}.root`)?.message;
  if (!message) return null;
  return <p className="text-[13px] font-medium text-bad">{message}</p>;
}
