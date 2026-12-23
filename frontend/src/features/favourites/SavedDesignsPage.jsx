import { useEffect, useRef } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { Button, LoadError } from '@/components/ui/index.js';
import { DesignCard, DesignCardSkeleton } from '@/features/designs/DesignCard.jsx';
import { PAGE_SIZE, readFilters } from '@/features/designs/libraryFilters.js';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { useListFavouritesQuery } from './favouritesApi.js';

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px]';
const toSearch = ({ page }) => (page > 1 ? `?page=${page}` : '');

function Empty() {
  return (
    <div className="grid justify-items-center gap-3 rounded-card border border-dashed border-line px-4 py-12 text-center">
      <p className="font-medium">No saved designs yet.</p>
      <p className="text-[14px] text-muted">Tap the heart on a design to keep it here.</p>
      <Button as={Link} to="/designs" variant="primary">
        Browse the design library
      </Button>
    </div>
  );
}

/** /me/favourites: the signed-in person's saved designs, most recently saved first. */
export default function SavedDesignsPage() {
  const { page } = readFilters(useSearchParams()[0]);
  const { data, isLoading, isFetching, isError, error, refetch } = useListFavouritesQuery({
    page,
    limit: PAGE_SIZE,
  });
  const items = data?.items ?? [];
  const total = data?.page?.total ?? 0;
  const pages = Math.ceil(total / PAGE_SIZE);

  // Removing a card takes its focused heart away: keep keyboard users on the page.
  const headingRef = useRef(null);
  const shown = useRef(items.length);
  useEffect(() => {
    if (items.length < shown.current && document.activeElement === document.body) {
      headingRef.current?.focus();
    }
    shown.current = items.length;
  }, [items.length]);

  // The last design of the last page was removed (or an old link): show the last page left.
  if (!isFetching && !isError && total > 0 && page > pages) {
    return <Navigate to={toSearch({ page: pages }) || '?'} replace />;
  }

  return (
    <>
      <title>Saved designs · Loopbook</title>
      <h1 ref={headingRef} tabIndex={-1} className="text-[clamp(1.7rem,3.6vw,2.5rem)] outline-none">
        Saved designs
      </h1>
      <p role="status" className="mt-2 mb-4 min-h-5 text-[13.5px] text-muted">
        {!isLoading && !isError && total > 0 && `${total} ${total === 1 ? 'design' : 'designs'}`}
      </p>
      <h2 className="sr-only">Designs</h2>

      {isError ? (
        <LoadError error={error} onRetry={refetch} />
      ) : isLoading || (total > 0 && items.length === 0) ? (
        <div className={GRID}>
          {Array.from({ length: 4 }, (_, i) => (
            <DesignCardSkeleton key={i} />
          ))}
        </div>
      ) : total === 0 ? (
        <Empty />
      ) : (
        <ul aria-busy={isFetching} className={GRID}>
          {items.map((d, i) => (
            <li key={d.id} className="grid">
              <DesignCard design={d} eager={i < 4} saved />
            </li>
          ))}
        </ul>
      )}
      {!isError && <Pagination filters={{ page }} pages={pages} toSearch={toSearch} />}
    </>
  );
}
