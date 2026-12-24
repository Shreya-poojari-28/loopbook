import { cn } from '@/utils/cn.js';

/**
 * A screen or list with nothing to show: a drawing, a short title, what to do next and the
 * buttons for it. For a whole page (not found, no access) pass `as="h1"`.
 */
export function EmptyState({
  art,
  eyebrow,
  title,
  as: Heading = 'h2',
  actions,
  className,
  children,
}) {
  const page = Heading === 'h1';
  return (
    <div
      className={cn(
        'stitched grid justify-items-center gap-3 rounded-panel border border-line bg-surface px-5 text-center',
        page ? 'py-12' : 'py-10',
        className,
      )}
    >
      {art}
      {(eyebrow || title) && (
        <div className="grid gap-1">
          {eyebrow && (
            <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">{eyebrow}</p>
          )}
          {title && (
            <Heading className={cn('text-balance', !page && 'text-[1.25rem]')}>{title}</Heading>
          )}
        </div>
      )}
      {children && (
        <div className="max-w-[46ch] text-[15px] text-balance text-muted">{children}</div>
      )}
      {actions && <div className="mt-1 flex flex-wrap justify-center gap-2.5">{actions}</div>}
    </div>
  );
}
