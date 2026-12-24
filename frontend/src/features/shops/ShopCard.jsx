import { Link } from 'react-router';
import { Awning, CrochetHook, YarnBall, YarnBasket, YarnLabel } from '@/components/art/index.js';
import { yarnFor } from '@/components/art/yarnColors.js';
import { Chip, Skeleton } from '@/components/ui/index.js';
import { imageUrl } from '@/utils/cloudinary.js';
import { formatRupees } from '@/utils/money.js';

const CARD = 'flex flex-col overflow-hidden rounded-card border border-line bg-surface';
/** The window sits under the awning, whose scallops hang over its top. */
const WINDOW = 'mx-3 -mt-3 h-40 overflow-hidden rounded-b-md border-4 border-t-0 border-peach';

/** The shop's designs, or some yarn while it has no photos. Shops are named below it. */
function ShopWindow({ covers, color }) {
  if (covers.length === 0) {
    return (
      <div
        aria-hidden="true"
        className={`${WINDOW} flex items-end justify-center gap-3 bg-sky px-2 pb-1.5`}
      >
        <YarnBall color={color} className="h-10" />
        <YarnBasket className="h-24" />
        <CrochetHook color={color} className="h-20 rotate-12" />
      </div>
    );
  }
  return (
    <div aria-hidden="true" className={`${WINDOW} flex gap-1 bg-peach`}>
      {covers.map((cover) => (
        <img
          key={cover.url}
          src={imageUrl(cover.url, { width: 360, height: 320 })}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full min-w-0 flex-1 object-cover"
        />
      ))}
    </div>
  );
}

/** A crocheter in a list, as a little shop front. `heading` is the level that fits the page. */
export function ShopCard({ shop, heading: Heading = 'h2' }) {
  const { designCount: count } = shop;
  const color = yarnFor(shop.handle);
  return (
    <Link
      to={`/c/${encodeURIComponent(shop.handle)}`}
      className={`${CARD} text-ink no-underline transition hover:border-accent hover:shadow-lift focus-visible:border-accent motion-safe:hover:-translate-y-0.5`}
    >
      <Awning color={color} className="relative h-9" />
      <ShopWindow covers={shop.covers} color={color} />
      <div className="flex flex-1 flex-col gap-2 p-4 pt-3">
        <div>
          <Heading className="text-[1.15rem] leading-snug font-semibold break-words">
            {shop.displayName}
          </Heading>
          {shop.city && <p className="text-[13.5px] text-muted">{shop.city}</p>}
        </div>
        {shop.bio && <p className="line-clamp-2 text-[14px] text-muted">{shop.bio}</p>}
        <div className="flex flex-wrap gap-1.5">
          {count > 0 && (
            <Chip>
              {count} {count === 1 ? 'design' : 'designs'}
            </Chip>
          )}
          {shop.acceptsCustom && <Chip tone="info">Takes custom orders</Chip>}
        </div>
        {shop.startingPrice !== null && (
          <p className="mt-auto pt-1">
            <YarnLabel>from {formatRupees(shop.startingPrice)}</YarnLabel>
          </p>
        )}
      </div>
    </Link>
  );
}

export function ShopCardSkeleton() {
  return (
    <div className={CARD}>
      <Skeleton className="h-9 w-full rounded-none" />
      <div className={WINDOW}>
        <Skeleton className="size-full rounded-none" />
      </div>
      <div className="grid gap-2 p-4 pt-3">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-8 w-24" />
      </div>
    </div>
  );
}
