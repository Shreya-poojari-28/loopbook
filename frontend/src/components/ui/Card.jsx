import { cn } from '@/utils/cn.js';

/**
 * Surface with a border. `interactive` adds the hover/focus border for clickable cards
 * (use with `as="a"` or a router Link); `padded={false}` for cards with edge-to-edge images.
 */
export function Card({
  as: Component = 'div',
  interactive = false,
  padded = true,
  className,
  children,
  ...props
}) {
  return (
    <Component
      className={cn(
        'rounded-card border-line bg-surface text-ink flex flex-col overflow-hidden border no-underline',
        padded && 'p-4',
        interactive && 'hover:border-accent focus-visible:border-accent transition-colors',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
