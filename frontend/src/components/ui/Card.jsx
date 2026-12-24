import { cn } from '@/utils/cn.js';

/**
 * Surface with a border. `interactive` adds the hover/focus border for clickable cards
 * (use with `as="a"` or a router Link); `padded={false}` for cards with edge-to-edge images.
 * `stitched` sews it on with a dashed thread just inside the edge.
 */
export function Card({
  as: Component = 'div',
  interactive = false,
  padded = true,
  stitched = false,
  className,
  children,
  ...props
}) {
  return (
    <Component
      className={cn(
        'flex flex-col overflow-hidden rounded-card border border-line bg-surface text-ink no-underline',
        padded && (stitched ? 'p-5' : 'p-4'),
        stitched &&
          'relative after:pointer-events-none after:absolute after:inset-[5px] after:rounded-[13px] after:border-2 after:border-dashed after:border-stitch',
        interactive &&
          'transition hover:border-accent hover:shadow-lift focus-visible:border-accent motion-safe:hover:-translate-y-0.5',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
