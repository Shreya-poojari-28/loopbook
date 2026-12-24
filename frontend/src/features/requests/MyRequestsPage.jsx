import { Link, Navigate, useSearchParams } from 'react-router';
import { CrochetHeart, ProjectBag, YarnBall } from '@/components/art/index.js';
import { YARN_TINTS, yarnFor } from '@/components/art/yarnColors.js';
import { Button, CardRowsSkeleton, LoadError, StatusChip } from '@/components/ui/index.js';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { imageUrl } from '@/utils/cloudinary.js';
import { cn } from '@/utils/cn.js';
import { formatDate } from '@/utils/date.js';
import { formatRupees } from '@/utils/money.js';
import { RequestProgress } from './RequestProgress.jsx';
import { useListMyRequestsQuery } from './requestsApi.js';

const OVER = new Set(['finished', 'declined', 'cancelled']);
const toSearch = ({ page }) => (page > 1 ? `?page=${page}` : '');

function Empty() {
  return (
    <div className="stitched grid justify-items-center gap-3 rounded-panel border border-line bg-surface px-5 py-10 text-center">
      <ProjectBag className="h-32" />
      <h2 className="text-[1.25rem]">No requests yet.</h2>
      <p className="max-w-[46ch] text-[14px] text-muted">
        Requests you send while signed in show up here. For one you sent without signing in, use its
        tracking link.
      </p>
      <div className="mt-1 flex flex-wrap justify-center gap-2.5">
        <Button as={Link} to="/crocheters" variant="primary">
          Choose a crocheter
        </Button>
        <Button as={Link} to="/designs">
          Browse the design library
        </Button>
      </div>
    </div>
  );
}

function MadeWithLove() {
  return (
    <p className="inline-flex items-center gap-1.5 justify-self-start rounded-full border-[1.5px] border-dashed border-stitch bg-blush py-1 pr-3 pl-2 text-[13px] font-semibold">
      <CrochetHeart filled className="size-5 text-art-line" />
      Made with love
    </p>
  );
}

/** One request; the title's link covers the whole card and opens the tracking page. */
function MyRequestCard({ request }) {
  const { design, shop, status } = request;
  const custom = request.type === 'custom';
  const title = custom ? 'Your custom piece' : (design?.title ?? 'Design no longer available');
  const color = yarnFor(shop?.handle ?? request.id);
  const facts = [
    `RQ-${request.number}`,
    `Sent ${formatDate(request.createdAt)}`,
    request.expectedBy && !OVER.has(status) && `Expected by ${formatDate(request.expectedBy)}`,
  ].filter(Boolean);

  return (
    <article className="relative grid h-full grid-cols-[88px_minmax(0,1fr)] content-start gap-x-4 gap-y-3.5 rounded-panel border border-line bg-surface p-4 shadow-puff transition focus-within:border-field-line hover:border-field-line motion-safe:hover:-translate-y-0.5 sm:grid-cols-[120px_minmax(0,1fr)] sm:p-5">
      <div
        className={cn(
          'grid size-22 place-items-center self-start overflow-hidden rounded-card sm:row-span-2 sm:size-30',
          YARN_TINTS[color].bg,
        )}
      >
        {design?.cover ? (
          <img
            src={imageUrl(design.cover.url, { width: 240, height: 240 })}
            alt=""
            width="120"
            height="120"
            className="size-full object-cover"
          />
        ) : (
          <YarnBall color={color} className="h-14 sm:h-18" />
        )}
      </div>
      <div className="grid content-start gap-1">
        <div>
          <StatusChip kind="request" value={status} />
        </div>
        <h2 className="text-[1.1rem]">
          <Link
            to={request.trackingPath}
            className="text-ink no-underline after:absolute after:inset-0 after:rounded-panel hover:underline"
          >
            {title}
          </Link>
        </h2>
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
      <div className="col-span-2 empty:hidden sm:col-span-1 sm:col-start-2">
        {status === 'finished' ? <MadeWithLove /> : <RequestProgress status={status} />}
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
        <ul
          aria-busy={isFetching}
          className={cn('grid gap-4 lg:grid-cols-2', isFetching && 'opacity-70')}
        >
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
