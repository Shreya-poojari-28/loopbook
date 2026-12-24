import { useEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import {
  CrochetHook,
  EmptyBasket,
  ScallopEdge,
  TangledYarn,
  YarnBasket,
} from '@/components/art/index.js';
import { Alert, Button, LoadError } from '@/components/ui/index.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { DesignCard, DesignCardSkeleton } from './DesignCard.jsx';
import { useBrowseDesignsInfiniteQuery, useListCategoriesQuery } from './designsApi.js';
import { FilterBar, SearchBox } from './LibraryFilters.jsx';
import { PAGE_SIZE, toApiParams, useLibraryFilters } from './libraryFilters.js';

function Intro({ role }) {
  if (role === 'crocheter') {
    return (
      <p className="mt-2.5 max-w-[52ch] text-muted">
        Choose the ones you want to sell, then set your price in{' '}
        <Link to="/shop/settings" className="text-accent underline">
          My shop
        </Link>
        . Have your own design? Add it in{' '}
        <Link to="/shop/designs" className="text-accent underline">
          My designs
        </Link>
        .
      </p>
    );
  }
  return (
    <p className="mt-2.5 max-w-[52ch] text-muted">
      Find something you love, then ask a crocheter to make it for you. Crocheters get the video and
      the written pattern to make it.
    </p>
  );
}

function resultsLabel(total, q) {
  const n = `${total} ${total === 1 ? 'design' : 'designs'}`;
  return q ? `${n} for “${q}”` : n;
}

function NoDesigns({ filtered, onClear }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-card border border-line bg-surface px-4 py-10 text-center">
      {filtered ? <TangledYarn className="h-28" /> : <EmptyBasket className="h-20" />}
      <p className="font-display text-[1.25rem] font-semibold">
        {filtered ? 'No designs match these filters.' : 'No designs yet.'}
      </p>
      {filtered && (
        <>
          <p className="text-muted">Try another word or fewer filters.</p>
          <Button variant="primary" onClick={onClear}>
            Clear filters
          </Button>
        </>
      )}
    </div>
  );
}

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px]';

/** Placeholders for the next designs. They ask for them when they are nearly in view. */
function NextDesigns({ count, onNear }) {
  const first = useRef(null);
  const near = useRef(onNear);
  useEffect(() => {
    near.current = onNear;
  }, [onNear]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && near.current(),
      { rootMargin: '600px 0px' },
    );
    observer.observe(first.current);
    return () => observer.disconnect();
  }, []);

  return Array.from({ length: count }, (_, i) => (
    <li key={i} ref={i === 0 ? first : undefined} aria-hidden="true" className="grid">
      <DesignCardSkeleton />
    </li>
  ));
}

/** /designs: the public design library. Search and filters are in the URL; more load on scroll. */
export default function DesignLibraryPage() {
  const { user } = useAuth();
  const location = useLocation();
  const { filters, update } = useLibraryFilters();
  const categories = useListCategoriesQuery();
  // Old links with ?page= still open; the list just starts at the top.
  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
  } = useBrowseDesignsInfiniteQuery(toApiParams({ ...filters, page: 1 }));

  // A design added while someone scrolls moves the rest along, so one can come back twice.
  const items = useMemo(() => {
    const byId = new Map();
    data?.pages.forEach((p) => p.items.forEach((d) => byId.has(d.id) || byId.set(d.id, d)));
    return [...byId.values()];
  }, [data]);
  const total = data?.pages.at(-1)?.page?.total ?? 0;
  const changing = isFetching && !isFetchingNextPage;
  const filtered = Boolean(filters.q || filters.category || filters.difficulty.length);

  const category = categories.data?.find((c) => c.slug === filters.category);
  const title = category ? `${category.name} designs` : 'Design library';

  return (
    <>
      <title>{`${title} · Loopbook`}</title>
      <div className="mb-7">
        <section className="grid items-center gap-6 rounded-t-panel bg-sky bg-stitches px-5 pt-7 pb-5 sm:grid-cols-[1fr_auto] sm:px-10">
          <div>
            <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">
              Design library
            </p>
            <h1 className="mt-1.5 max-w-[22ch] text-[clamp(1.7rem,3.6vw,2.5rem)]">
              Every design comes with a video and a written pattern.
            </h1>
            <Intro role={user?.role} />
            <div className="mt-5">
              <SearchBox
                value={filters.q}
                onSearch={(q) => update({ q, sort: q ? filters.sort : '' })}
              />
            </div>
          </div>
          <div className="hidden items-end sm:flex">
            <YarnBasket className="h-32 md:h-44" />
            <CrochetHook color="blue" className="h-24 rotate-12 md:h-36" />
          </div>
        </section>
        <ScallopEdge className="text-sky" />
      </div>

      <FilterBar filters={filters} categories={categories.data ?? []} onChange={update} />

      <div className="mt-5">
        {/* Cards use h3 titles; this keeps the heading levels in order for screen readers. */}
        <h2 className="sr-only">Designs</h2>
        <p role="status" className="mb-3 min-h-5 text-[13.5px] text-muted">
          {data && resultsLabel(total, filters.q)}
        </p>

        {isError && !items.length ? (
          <LoadError error={error} onRetry={refetch} />
        ) : isLoading ? (
          <div className={GRID}>
            {Array.from({ length: PAGE_SIZE }, (_, i) => (
              <DesignCardSkeleton key={i} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <NoDesigns
            filtered={filtered}
            onClear={() => update({ q: '', category: '', difficulty: [], sort: '' })}
          />
        ) : (
          <ul
            aria-busy={isFetching}
            className={`${GRID} transition-opacity ${changing ? 'opacity-60' : ''}`}
          >
            {items.map((d, i) => (
              <li key={d.id} className="grid">
                <DesignCard design={d} eager={i < 4} librarySearch={location.search} />
              </li>
            ))}
            {hasNextPage && !isError && !changing && (
              <NextDesigns
                // A new observer after each page, so a tall screen keeps filling up.
                key={data.pages.length}
                count={Math.min(PAGE_SIZE, Math.max(1, total - items.length))}
                onNear={() => !isFetching && fetchNextPage()}
              />
            )}
          </ul>
        )}

        {isError && items.length > 0 && (
          <div className="mt-6">
            <LoadError error={error} onRetry={() => (hasNextPage ? fetchNextPage() : refetch())} />
          </div>
        )}
      </div>
    </>
  );
}
