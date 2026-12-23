import { Link, Navigate, useSearchParams } from 'react-router';
import { Button, CardRowsSkeleton, LoadError, StatusChip } from '@/components/ui/index.js';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { imageUrl } from '@/utils/cloudinary.js';
import { cn } from '@/utils/cn.js';
import { formatDate } from '@/utils/date.js';
import { formatRupees } from '@/utils/money.js';
import { useListMyRequestsQuery } from './requestsApi.js';

const OVER = new Set(['finished', 'declined', 'cancelled']);
const toSearch = ({ page }) => (page > 1 ? `?page=${page}` : '');

function Empty() {
  return (
    <div className="grid justify-items-center gap-3 rounded-card border border-dashed border-line px-4 py-12 text-center">
      <p className="font-medium">No requests yet.</p>
      <p className="max-w-[46ch] text-[14px] text-muted">
        Requests you send while signed in show up here. For one you sent without signing in, use its
        tracking link.
      </p>
      <Button as={Link} to="/designs" variant="primary">
        Browse the design library
      </Button>
    </div>
  );
}

/** One request; the title's link covers the whole card and opens the tracking page. */
function MyRequestCard({ request }) {
  const { design, shop } = request;
  const custom = request.type === 'custom';
  const title = custom ? 'Your custom piece' : (design?.title ?? 'Design no longer available');
  const facts = [
    `RQ-${request.number}`,
    `Sent ${formatDate(request.createdAt)}`,
    request.expectedBy &&
      !OVER.has(request.status) &&
      `Expected by ${formatDate(request.expectedBy)}`,
  ].filter(Boolean);

  return (
    <article className="relative grid grid-cols-[72px_minmax(0,1fr)] gap-3.5 rounded-panel border border-line bg-surface p-4 focus-within:border-field-line hover:border-field-line">
      <div className="size-[72px] overflow-hidden rounded-md bg-sunk">
        {design?.cover && (
          <img
            src={imageUrl(design.cover.url, { width: 144, height: 144 })}
            alt=""
            width="72"
            height="72"
            className="size-full object-cover"
          />
        )}
      </div>
      <div className="grid content-start gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[1.02rem]">
            <Link
              to={request.trackingPath}
              className="text-ink no-underline after:absolute after:inset-0 after:rounded-panel hover:underline"
            >
              {title}
            </Link>
          </h2>
          <StatusChip kind="request" value={request.status} />
        </div>
        <p className="text-[14px]">
          {shop ? `From ${shop.displayName}` : 'This shop is no longer available'}
          {request.price != null && (
            <>
              {' · '}
              <b className="tabular-nums">{formatRupees(request.price)}</b>
            </>
          )}
        </p>
        {custom && request.description && (
          <p className="line-clamp-2 text-[13.5px] text-muted">{request.description}</p>
        )}
        <p className="text-[13px] text-muted">{facts.join(' · ')}</p>
      </div>
    </article>
  );
}

/** /me/requests: requests the signed-in customer sent, newest first. */
export default function MyRequestsPage() {
  const [params] = useSearchParams();
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const { data, isLoading, isFetching, isError, error, refetch } = useListMyRequestsQuery(
    { page },
    // Makers change the status at any time: never show an old list on the way in.
    { refetchOnMountOrArgChange: true },
  );
  const items = data?.items ?? [];
  const total = data?.page?.total ?? 0;
  const pages = data?.page?.pages ?? 0;

  // An old link past the end: show the last page.
  if (!isFetching && !isError && total > 0 && page > pages) {
    return <Navigate to={toSearch({ page: pages }) || '?'} replace />;
  }

  return (
    <>
      <title>My requests · Loopbook</title>
      <h1 className="text-[clamp(1.7rem,3.6vw,2.5rem)]">My requests</h1>
      <p role="status" className="mt-2 mb-4 min-h-5 text-[13.5px] text-muted">
        {!isLoading && !isError && total > 0 && `${total} ${total === 1 ? 'request' : 'requests'}`}
      </p>

      {isError ? (
        <LoadError error={error} onRetry={refetch} fallback={'Couldn’t load your requests.'} />
      ) : isLoading || (total > 0 && items.length === 0) ? (
        <CardRowsSkeleton label="Loading your requests" />
      ) : total === 0 ? (
        <Empty />
      ) : (
        <ul aria-busy={isFetching} className={cn('grid gap-3', isFetching && 'opacity-70')}>
          {items.map((r) => (
            <li key={r.id}>
              <MyRequestCard request={r} />
            </li>
          ))}
        </ul>
      )}
      {!isError && <Pagination filters={{ page }} pages={pages} toSearch={toSearch} />}
    </>
  );
}
