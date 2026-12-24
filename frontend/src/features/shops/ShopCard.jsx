import { Link } from 'react-router';
import { Chip } from '@/components/ui/index.js';
import { imageUrl } from '@/utils/cloudinary.js';
import { formatRupees } from '@/utils/money.js';

function Covers({ covers }) {
  return (
    <div aria-hidden="true" className="flex h-32 gap-0.5 bg-sunk">
      {covers.map((cover) => (
        <img
          key={cover.url}
          src={imageUrl(cover.url, { width: 360, height: 256 })}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full min-w-0 flex-1 object-cover"
        />
      ))}
    </div>
  );
}

/** A crocheter in a list. `heading` is the level that fits the page. */
export function ShopCard({ shop, heading: Heading = 'h2' }) {
  const { designCount: count } = shop;
  return (
    <Link
      to={`/c/${encodeURIComponent(shop.handle)}`}
      className="flex flex-col overflow-hidden rounded-card border border-line bg-surface text-ink no-underline hover:border-accent focus-visible:border-accent"
    >
      <Covers covers={shop.covers} />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div>
          <Heading className="text-[1.1rem] leading-snug font-semibold break-words">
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
          <p className="mt-auto pt-1 font-display font-semibold tabular-nums">
            from {formatRupees(shop.startingPrice)}
          </p>
        )}
      </div>
    </Link>
  );
}
