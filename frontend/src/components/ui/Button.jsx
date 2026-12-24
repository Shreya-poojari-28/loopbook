import { cn } from '@/utils/cn.js';
import { Spinner } from './Spinner.jsx';

const VARIANTS = {
  primary: 'border-accent bg-accent text-accent-ink shadow-puff hover:brightness-110',
  secondary: 'border-line bg-surface text-ink shadow-puff hover:border-field-line',
  whatsapp: 'border-wa bg-wa text-white shadow-puff hover:brightness-110',
  danger: 'border-bad bg-bad text-white shadow-puff hover:brightness-110 dark:text-bg',
  ghost: 'border-transparent bg-transparent text-muted hover:bg-sunk hover:text-ink',
};

const SIZES = {
  sm: 'gap-1.5 px-3 py-1.5 text-[13px]',
  md: 'gap-1.5 px-[18px] py-[9px] text-[15px]',
};

/**
 * Button, or any element/component given as `as` (e.g. `as="a"` or a router Link).
 * `loading` disables it and shows a spinner while keeping its width.
 */
export function Button({
  as: Component = 'button',
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled = false,
  className,
  children,
  ...props
}) {
  const isButton = Component === 'button';
  const inactive = disabled || loading;
  return (
    <Component
      type={isButton ? (props.type ?? 'button') : undefined}
      disabled={isButton ? inactive : undefined}
      aria-disabled={!isButton && inactive ? true : undefined}
      aria-busy={loading || undefined}
      className={cn(
        'relative inline-flex items-center justify-center rounded-full border font-semibold whitespace-nowrap no-underline transition',
        // A small squish, like pressing a ball of yarn.
        'motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-[.97]',
        'disabled:cursor-not-allowed disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading && (
        <span className="absolute inset-0 grid place-items-center">
          <Spinner />
        </span>
      )}
      <span className={cn('inline-flex items-center gap-[inherit]', loading && 'invisible')}>
        {children}
      </span>
    </Component>
  );
}
