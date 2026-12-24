import { useEffect, useRef } from 'react';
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
import { useListCategoriesQuery, useListDesignsQuery } from './designsApi.js';
import { FilterBar, SearchBox } from './LibraryFilters.jsx';
import { PAGE_SIZE, toApiParams, useLibraryFilters } from './libraryFilters.js';
import { Pagination } from './Pagination.jsx';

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

/** /designs: the public design library with search, filters and pages, all in the URL. */
export default function DesignLibraryPage() {
  const { user } = useAuth();
  const location = useLocation();
  const { filters, update } = useLibraryFilters();
  const categories = useListCategoriesQuery();
  const designs = useListDesignsQuery(toApiParams(filters));
  const resultsRef = useRef(null);
  const firstPage = useRef(filters.page);

  const { data, isLoading, isFetching, isError, error, refetch } = designs;
  const items = data?.items ?? [];
  const total = data?.page?.total ?? 0;
  const pages = data?.page?.pages ?? 0;
  const filtered = Boolean(filters.q || filters.category || filters.difficulty.length);

  // On a page change, bring the top of the results into view (not on first load).
  useEffect(() => {
    if (firstPage.current === filters.page) return;
    firstPage.current = filters.page;
    resultsRef.current?.scrollIntoView({ block: 'start' });
  }, [filters.page]);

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

      <div ref={resultsRef} className="mt-5 scroll-mt-28">
        {/* Cards use h3 titles; this keeps the heading levels in order for screen readers. */}
        <h2 className="sr-only">Designs</h2>
        <p role="status" className="mb-3 min-h-5 text-[13.5px] text-muted">
          {!isLoading && !isError && resultsLabel(total, filters.q)}
        </p>

        {isError ? (
          <LoadError error={error} onRetry={refetch} />
        ) : isLoading ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px]">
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
            className={`grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px] transition-opacity ${isFetching ? 'opacity-60' : ''}`}
          >
            {items.map((d, i) => (
              <li key={d.id} className="grid">
                <DesignCard design={d} eager={i < 4} librarySearch={location.search} />
              </li>
            ))}
          </ul>
        )}

        {!isError && <Pagination filters={filters} pages={pages} />}
      </div>
    </>
  );
}
