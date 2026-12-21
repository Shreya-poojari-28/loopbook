import { cn } from '@/utils/cn.js';

/** Checkbox with its label; passes `ref` and the rest to <input> (React Hook Form friendly). */
export function Checkbox({ label, hint, className, ...props }) {
  return (
    <label className={cn('flex items-start gap-2.5 text-[14px]', className)}>
      <input
        type="checkbox"
        className="accent-accent mt-[3px] size-4 shrink-0 disabled:cursor-not-allowed"
        {...props}
      />
      <span className="grid gap-0.5">
        {label}
        {hint && <span className="text-muted text-[12.5px]">{hint}</span>}
      </span>
    </label>
  );
}
