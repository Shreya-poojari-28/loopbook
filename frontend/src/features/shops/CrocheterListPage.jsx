import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button, LoadError, LoadingShape, Skeleton } from '@/components/ui/index.js';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { ShopCard } from './ShopCard.jsx';
import { useListShopsQuery } from './shopsApi.js';

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-[18px]';
const toSearch = ({ page }) => (page > 1 ? `?page=${page}` : '');

function ListSkeleton() {
  return (
    <LoadingShape label="Loading crocheters" className={GRID}>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-card border border-line bg-surface">
          <Skeleton className="h-32 w-full rounded-none" />
          <div className="grid gap-2 p-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      ))}
    </LoadingShape>
  );
}

/** /crocheters: choose who to order from, for customers who came without a shop link. */
export default function CrocheterListPage() {
  const page = Math.min(
    Math.max(Number.parseInt(useSearchParams()[0].get('page'), 10) || 1, 1),
    1000,
  );
  const { data, isLoading, isFetching, isError, error, refetch } = useListShopsQuery({ page });
  const shops = data?.items ?? [];
  const resultsRef = useRef(null);
  const lastPage = useRef(page);

  // On a page change, bring the top of the results into view (not on first load).
  useEffect(() => {
    if (lastPage.current === page) return;
    lastPage.current = page;
    resultsRef.current?.scrollIntoView({ block: 'start' });
  }, [page]);

  return (
    <>
      <title>Choose a crocheter · Loopbook</title>
      <meta
        name="description"
        content="Find a crocheter to make your order. See their designs, prices and city."
      />
      <header className="mb-6">
        <h1 className="text-[clamp(1.7rem,3.6vw,2.5rem)]">Choose a crocheter</h1>
        <p className="mt-2 max-w-[56ch] text-muted">
          Open a shop to see what they make and their prices, then send them a request. Already know
          the design you want?{' '}
          <Link to="/designs" className="text-accent underline">
            Browse all designs
          </Link>{' '}
          and see who makes it.
        </p>
      </header>

      <div ref={resultsRef} className="scroll-mt-28">
        {isError ? (
          <LoadError error={error} onRetry={refetch} fallback="Couldn’t load the crocheters." />
        ) : isLoading ? (
          <ListSkeleton />
        ) : shops.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-card border border-dashed border-line px-4 py-12 text-center">
            <p className="font-medium">
              {page > 1 ? 'There are no more crocheters.' : 'No crocheters are taking orders yet.'}
            </p>
            <Button as={Link} to={page > 1 ? '/crocheters' : '/designs'}>
              {page > 1 ? 'Back to the first page' : 'Browse designs'}
            </Button>
          </div>
        ) : (
          <ul
            aria-label="Crocheters"
            aria-busy={isFetching}
            className={`${GRID} transition-opacity ${isFetching ? 'opacity-60' : ''}`}
          >
            {shops.map((shop) => (
              <li key={shop.handle} className="grid">
                <ShopCard shop={shop} />
              </li>
            ))}
          </ul>
        )}
        {!isError && (
          <Pagination filters={{ page }} pages={data?.page?.pages ?? 0} toSearch={toSearch} />
        )}
      </div>
    </>
  );
}
