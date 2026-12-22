import { Link } from 'react-router';
import { Alert, Button, Spinner } from '@/components/ui/index.js';
import { cn } from '@/utils/cn.js';
import { plural } from './chartScale.js';
import { RequestsChart } from './RequestsChart.jsx';
import { useGetAdminStatsQuery } from './statsApi.js';

const n = (v) => (v ?? 0).toLocaleString('en-IN');

function Tile({ value, label, detail, to }) {
  const body = (
    <>
      <span className="text-[1.9rem] leading-none font-bold">{value}</span>
      <span className="font-medium">{label}</span>
      {detail && <span className="text-[12.5px] text-muted">{detail}</span>}
    </>
  );
  const cls = 'grid content-start gap-1.5 rounded-panel border border-line bg-surface p-4';
  return to ? (
    <Link to={to} className={cn(cls, 'text-ink no-underline hover:border-accent')}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function TopList({ title, items, metric, unit }) {
  return (
    <section
      aria-label={title}
      className="grid content-start gap-3 rounded-panel border border-line bg-surface p-4"
    >
      <h2 className="text-[1rem]">{title}</h2>
      {items.length === 0 ? (
        <p className="text-[13.5px] text-muted">No published designs yet.</p>
      ) : (
        <ol className="grid gap-2">
          {items.map((d, i) => (
            <li key={d.id} className="grid grid-cols-[1.5rem_1fr_auto] items-baseline gap-2">
              <span className="text-[13px] text-muted tabular-nums">{i + 1}.</span>
              <span className="min-w-0">
                <Link to={`/designs/${d.slug}`} className="text-ink">
                  {d.title}
                </Link>
                {d.original && (
                  <span className="text-[12.5px] text-muted"> · by {d.original.name}</span>
                )}
              </span>
              <span className="text-[13.5px] tabular-nums">{plural(d[metric], unit)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const OPEN = ['sent', 'accepted', 'paid', 'in_progress', 'shipped'];

/** /admin: counts at a glance, requests per week and the most requested designs. */
export default function AdminDashboardPage() {
  const {
    data: s,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetAdminStatsQuery({
    weeks: 12,
  });

  return (
    <section className="grid gap-5">
      <title>Dashboard · Admin · Loopbook</title>
      <h1 className="text-[1.6rem]">Dashboard</h1>

      {isError ? (
        <Alert>
          <span className="flex flex-wrap items-center justify-between gap-3">
            {error?.message ?? 'Couldn’t load the numbers.'}
            <Button size="sm" onClick={refetch}>
              Try again
            </Button>
          </span>
        </Alert>
      ) : isLoading || !s ? (
        <div className="grid min-h-[30vh] place-items-center text-muted">
          <Spinner className="size-6" label="Loading the dashboard" />
        </div>
      ) : (
        <div className={cn('grid gap-5', isFetching && 'opacity-70')} aria-busy={isFetching}>
          {s.designs.pendingReviews > 0 && (
            <Alert tone="info">
              <span className="flex flex-wrap items-center justify-between gap-3">
                {s.designs.pendingReviews === 1
                  ? '1 original design is waiting for review.'
                  : `${s.designs.pendingReviews} original designs are waiting for review.`}
                <Button as={Link} size="sm" to="/admin/reviews">
                  Review now
                </Button>
              </span>
            </Alert>
          )}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile
              value={n(s.designs.library.published)}
              label="Library designs"
              detail={`${n(s.designs.originals.published)} originals in shops · ${n(s.designs.library.draft)} drafts`}
              to="/admin/designs"
            />
            <Tile
              value={n(s.designs.pendingReviews)}
              label="Waiting for review"
              to="/admin/reviews"
            />
            <Tile
              value={n(s.requests.thisWeek)}
              label="Requests this week"
              detail={`${n(OPEN.reduce((t, k) => t + (s.requests.byStatus[k] ?? 0), 0))} open · ${n(s.requests.total)} in all`}
            />
            <Tile
              value={n(s.shops.total)}
              label="Crocheter shops"
              detail={`${n(s.shops.acceptingCustom)} take custom orders · ${n(s.users.customer)} customers`}
            />
          </div>

          <div className="rounded-panel border border-line bg-surface p-4">
            <RequestsChart weeks={s.requestsPerWeek} />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <TopList
              title="Most requested"
              items={s.topDesigns.byRequests}
              metric="requests"
              unit="request"
            />
            <TopList title="Most viewed" items={s.topDesigns.byViews} metric="views" unit="view" />
          </div>
        </div>
      )}
    </section>
  );
}
