import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { Alert, Button } from '@/components/ui/index.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { DesignCard, DesignCardSkeleton } from './DesignCard.jsx';
import { useListCategoriesQuery, useListDesignsQuery } from './designsApi.js';
import { FilterBar, SearchBox } from './LibraryFilters.jsx';
import { PAGE_SIZE, toApiParams, useLibraryFilters } from './libraryFilters.js';
import { Pagination } from './Pagination.jsx';

const YARN = [
  'bg-yarn-pink',
  'bg-yarn-yellow',
  'bg-yarn-mint',
  'bg-yarn-lilac',
  'bg-yarn-orange',
  'bg-yarn-blue',
];

function Intro({ role }) {
  if (role === 'crocheter') {
    return (
      <p className="mt-2.5 max-w-[52ch] text-muted">
        Choose the ones you want to sell, then set your price in{' '}
        <Link to="/shop/settings">My shop</Link>. Have your own design? Add it in{' '}
        <Link to="/shop/designs">My designs</Link>.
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
      <section className="mb-7 grid items-center gap-6 md:grid-cols-[1fr_auto]">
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
        <div aria-hidden="true" className="hidden grid-cols-3 gap-3 md:grid">
          {YARN.map((c) => (
            <div key={c} className={`size-14 rounded-full shadow-inner ${c}`} />
          ))}
        </div>
      </section>

      <FilterBar filters={filters} categories={categories.data ?? []} onChange={update} />

      <div ref={resultsRef} className="mt-5 scroll-mt-28">
        <p role="status" className="mb-3 min-h-5 text-[13.5px] text-muted">
          {!isLoading && !isError && resultsLabel(total, filters.q)}
        </p>

        {isError ? (
          <Alert>
            <span className="flex flex-wrap items-center justify-between gap-3">
              {error?.message ?? 'Something went wrong.'}
              <Button size="sm" onClick={refetch}>
                Try again
              </Button>
            </span>
          </Alert>
        ) : isLoading ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px]">
            {Array.from({ length: PAGE_SIZE }, (_, i) => (
              <DesignCardSkeleton key={i} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-card border border-dashed border-line px-4 py-12 text-center">
            <p className="font-medium">
              {filtered ? 'No designs match these filters.' : 'No designs yet.'}
            </p>
            {filtered && (
              <>
                <p className="text-[14px] text-muted">Try another word or fewer filters.</p>
                <Button onClick={() => update({ q: '', category: '', difficulty: [], sort: '' })}>
                  Clear filters
                </Button>
              </>
            )}
          </div>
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
