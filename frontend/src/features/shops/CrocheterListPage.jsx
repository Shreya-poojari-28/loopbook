import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { EmptyBasket, Mascot, ScallopEdge, YarnShelf } from '@/components/art/index.js';
import { Button, LoadError, LoadingShape } from '@/components/ui/index.js';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { ShopCard, ShopCardSkeleton } from './ShopCard.jsx';
import { useListShopsQuery } from './shopsApi.js';

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-[18px]';
const toSearch = ({ page }) => (page > 1 ? `?page=${page}` : '');

function ListSkeleton() {
  return (
    <LoadingShape label="Loading crocheters" className={GRID}>
      {Array.from({ length: 6 }, (_, i) => (
        <ShopCardSkeleton key={i} />
      ))}
    </LoadingShape>
  );
}

/** The bunny with nothing in the basket yet, and somewhere else to go. */
function NoShops({ pastTheEnd }) {
  return (
    <div className="grid justify-items-center gap-4 rounded-card border border-line bg-surface px-4 py-10 text-center">
      <div className="flex items-end">
        <Mascot className="h-36" />
        <EmptyBasket className="-ml-2 h-14" />
      </div>
      <div className="grid gap-1">
        <h2 className="text-[1.25rem]">
          {pastTheEnd ? 'There are no more crocheters.' : 'No crocheters are taking orders yet.'}
        </h2>
        <p className="max-w-[42ch] text-muted">
          {pastTheEnd
            ? 'You’ve reached the end of the list.'
            : 'The shops are still winding their yarn. Look through the designs while you wait.'}
        </p>
      </div>
      <Button as={Link} to={pastTheEnd ? '/crocheters' : '/designs'} variant="primary">
        {pastTheEnd ? 'Back to the first page' : 'Browse designs'}
      </Button>
    </div>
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
      <div className="mb-7">
        <header className="grid items-center gap-x-8 gap-y-5 rounded-t-panel bg-butter bg-stitches px-5 pt-7 pb-5 sm:px-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h1>Choose a crocheter</h1>
            <p className="mt-2 max-w-[52ch]">
              Open a shop to see what they make and their prices, then send them a request. Already
              know the design you want?{' '}
              <Link to="/designs" className="text-accent underline">
                Browse all designs
              </Link>{' '}
              and see who makes it.
            </p>
          </div>
          {/* Only the top shelf on phones, so the shops start sooner. */}
          <div className="mx-auto aspect-[300/80] w-full max-w-64 overflow-hidden md:aspect-auto md:max-w-80">
            <YarnShelf className="w-full" />
          </div>
        </header>
        <ScallopEdge className="text-butter" />
      </div>

      <div ref={resultsRef} className="scroll-mt-28">
        {isError ? (
          <LoadError error={error} onRetry={refetch} fallback="Couldn’t load the crocheters." />
        ) : isLoading ? (
          <ListSkeleton />
        ) : shops.length === 0 ? (
          <NoShops pastTheEnd={page > 1} />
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
