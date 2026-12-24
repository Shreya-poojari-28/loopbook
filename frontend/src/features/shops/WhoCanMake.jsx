import { useState } from 'react';
import { Link } from 'react-router';
import { YarnAvatar } from '@/components/art/index.js';
import { yarn, yarnFor } from '@/components/art/yarnColors.js';
import { Button, LoadError, LoadingShape, Skeleton } from '@/components/ui/index.js';
import { formatRupees } from '@/utils/money.js';
import { useListDesignShopsQuery } from './shopsApi.js';

const FIRST = 5;

/** A crocheter as the paper label on a ball of yarn, with a band in their own colour. */
function Maker({ shop, design }) {
  const days = shop.deliveryDays;
  return (
    <Link
      to={`/designs/${design.slug}?shop=${encodeURIComponent(shop.handle)}`}
      className="flex items-center gap-2.5 overflow-hidden rounded-l-2xl rounded-r-md border border-stitch bg-surface pr-3.5 text-ink no-underline transition hover:border-accent hover:shadow-lift focus-visible:border-accent motion-safe:hover:-translate-y-0.5"
    >
      <span
        aria-hidden="true"
        className="w-3 shrink-0 self-stretch border-r-2 border-dashed border-white/80"
        style={{ backgroundColor: yarn(yarnFor(shop.handle)) }}
      />
      <YarnAvatar name={shop.displayName} seed={shop.handle} className="size-10" />
      <span className="grid min-w-0 flex-1 py-3">
        <span className="font-medium break-words">{shop.displayName}</span>
        <span className="text-[13px] text-muted">
          {shop.city && `${shop.city} · `}ready in about {days} {days === 1 ? 'day' : 'days'}
        </span>
      </span>
      <span className="shrink-0 font-display text-[1.1rem] font-semibold tabular-nums">
        {formatRupees(shop.price)}
      </span>
    </Link>
  );
}

/** Nobody in the list makes it: an original sold only by its maker, or not offered yet. */
function NoMakers({ design }) {
  return (
    <>
      <p className="text-[14px] text-muted">
        {design.original
          ? `This is ${design.original.name}’s own design. Open their shop link (it’s often in their Instagram bio) to request it.`
          : 'No crocheter lists this design yet. Some take custom orders, so you can ask one of them to make it.'}
      </p>
      <div>
        <Button as={Link} to="/crocheters">
          See all crocheters
        </Button>
      </div>
    </>
  );
}

/** On a design opened without a shop: choose who makes it. Picking one shows their offer. */
export function WhoCanMake({ design }) {
  const { data: shops, isLoading, isError, error, refetch } = useListDesignShopsQuery(design.slug);
  const [all, setAll] = useState(false);
  const shown = all ? shops : shops?.slice(0, FIRST);
  return (
    <section
      aria-labelledby="makers"
      className="grid gap-3 rounded-card border border-line bg-blush p-4"
    >
      <h2 id="makers" tabIndex={-1} className="scroll-mt-32 text-[1.05rem]">
        Who can make this
      </h2>
      {isError ? (
        <LoadError error={error} onRetry={refetch} fallback="Couldn’t load who makes this." />
      ) : isLoading ? (
        <LoadingShape label="Loading who makes this" className="grid gap-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </LoadingShape>
      ) : shops.length === 0 ? (
        <NoMakers design={design} />
      ) : (
        <>
          <p className="text-[14px] text-muted">
            Choose a crocheter to send a request. You won’t pay on this site.
          </p>
          <ul className="grid gap-2">
            {shown.map((shop) => (
              <li key={shop.handle}>
                <Maker shop={shop} design={design} />
              </li>
            ))}
          </ul>
          {shops.length > shown.length && (
            <div>
              <Button size="sm" onClick={() => setAll(true)}>
                Show all {shops.length}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
