import { useEffect, useRef } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { EmptyBasket, ScallopEdge, WishBasket } from '@/components/art/index.js';
import { Button, LoadError } from '@/components/ui/index.js';
import { DesignCard, DesignCardSkeleton } from '@/features/designs/DesignCard.jsx';
import { PAGE_SIZE, readFilters } from '@/features/designs/libraryFilters.js';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { useListFavouritesQuery } from './favouritesApi.js';
import { Unravelling } from './Unravelling.jsx';
import { useUnravelling } from './useUnravelling.js';

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px]';
const toSearch = ({ page }) => (page > 1 ? `?page=${page}` : '');

function Empty() {
  return (
    <div className="stitched grid justify-items-center gap-3 rounded-panel border border-line bg-surface px-5 py-10 text-center">
      <EmptyBasket className="h-24" />
      <p className="font-display text-[1.25rem] font-semibold">No saved designs yet.</p>
      <p className="text-[14px] text-muted">Tap the heart on a design to keep it here.</p>
      <Button as={Link} to="/designs" variant="primary" className="mt-1">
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

  const cards = useUnravelling(data?.items);
  const empty = !isLoading && !isError && total === 0;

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
      <div className="mb-6">
        <header className="flex items-center justify-between gap-4 rounded-t-panel bg-blush bg-stitches px-5 py-6 sm:px-10">
          <div>
            <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">
              Your wish basket
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-1 text-[clamp(1.7rem,3.6vw,2.5rem)] outline-none"
            >
              Saved designs
            </h1>
            <p role="status" className="mt-1.5 min-h-5 text-[14px] text-muted">
              {!isLoading &&
                !isError &&
                total > 0 &&
                `${total} ${total === 1 ? 'design' : 'designs'}`}
            </p>
          </div>
          {/* With nothing saved, the empty basket below is the drawing. */}
          {!empty && <WishBasket className="h-24 sm:h-36" />}
        </header>
        <ScallopEdge className="text-blush" />
      </div>
      <h2 className="sr-only">Designs</h2>

      {isError ? (
        <LoadError error={error} onRetry={refetch} />
      ) : isLoading || (total > 0 && items.length === 0) ? (
        <div className={GRID}>
          {Array.from({ length: 4 }, (_, i) => (
            <DesignCardSkeleton key={i} />
          ))}
        </div>
      ) : empty ? (
        <Empty />
      ) : (
        <ul aria-busy={isFetching} className={GRID}>
          {cards.map(({ id, design }, i) =>
            design ? (
              <li key={id} className="grid">
                <DesignCard design={design} eager={i < 4} saved />
              </li>
            ) : (
              <Unravelling key={`gone-${id}`} />
            ),
          )}
        </ul>
      )}
      {!isError && <Pagination filters={{ page }} pages={pages} toSearch={toSearch} />}
    </>
  );
}
