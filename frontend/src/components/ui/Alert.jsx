import { cn } from '@/utils/cn.js';

const TONES = {
  error: 'border-bad/30 bg-bad-soft text-bad',
  info: 'border-info/30 bg-info-soft text-info',
  success: 'border-accent/30 bg-accent-soft text-accent',
};

/** Message box at the top of a form. Errors are announced to screen readers right away. */
export function Alert({ tone = 'error', className, children }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-md border px-3 py-2.5 text-[14px] font-medium',
        TONES[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}
