import { cn } from '@/utils/cn.js';

const TONES = {
  neutral: 'bg-sunk text-muted',
  accent: 'bg-accent-soft text-accent',
  warn: 'bg-warn-soft text-warn',
  info: 'bg-info-soft text-info',
  bad: 'bg-bad-soft text-bad',
};

/** Small rounded label. `as="button"` with `aria-pressed` makes a filter chip. */
export function Chip({ as: Component = 'span', tone = 'neutral', className, children, ...props }) {
  return (
    <Component
      className={cn(
        'inline-flex items-center gap-[5px] rounded-full px-[9px] py-[3px] text-xs font-semibold whitespace-nowrap',
        TONES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
