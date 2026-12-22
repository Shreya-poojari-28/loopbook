import { Link } from 'react-router';
import { cn } from '@/utils/cn.js';
import { filtersToSearch, pageList } from './libraryFilters.js';

const box =
  'grid min-w-10 place-items-center rounded-md border px-3 py-2 text-sm font-medium no-underline';

/**
 * Links (not buttons), so every page has its own address. `toSearch(filters)` builds the
 * query string; it defaults to the library's.
 */
export function Pagination({ filters, pages, toSearch = filtersToSearch }) {
  if (!pages || pages < 2) return null;
  const current = Math.min(filters.page, pages);
  const href = (page) => toSearch({ ...filters, page }) || '?';
  return (
    <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
      {current > 1 && (
        <Link to={href(current - 1)} rel="prev" className={cn(box, 'border-line text-ink')}>
          ← Previous
        </Link>
      )}
      {pageList(current, pages).map((p, i) =>
        p === null ? (
          <span key={`gap${i}`} aria-hidden="true" className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={p}
            to={href(p)}
            aria-current={p === current ? 'page' : undefined}
            aria-label={`Page ${p}`}
            className={cn(
              box,
              p === current
                ? 'border-ink bg-ink text-bg'
                : 'border-line text-ink hover:border-field-line',
            )}
          >
            {p}
          </Link>
        ),
      )}
      {current < pages && (
        <Link to={href(current + 1)} rel="next" className={cn(box, 'border-line text-ink')}>
          Next →
        </Link>
      )}
    </nav>
  );
}
