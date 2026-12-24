import { Link } from 'react-router';
import { Chip } from '@/components/ui/index.js';
import { FavouriteButton } from '@/features/favourites/FavouriteButton.jsx';
import { imageSrcSet, imageUrl } from '@/utils/cloudinary.js';
import { formatRupees } from '@/utils/money.js';
import { Difficulty } from './Difficulty.jsx';

const hours = (h) => (h == null ? null : h < 1 ? `${Math.round(h * 60)} min` : `${h} h`);

/** Sewn on: a dashed thread between the edge and the photo. */
const CARD =
  'relative flex flex-col rounded-card border border-line bg-surface p-2.5 after:pointer-events-none after:absolute after:inset-1 after:rounded-[14px] after:border-[1.5px] after:border-dashed after:border-stitch';

/**
 * Gallery card: cover, title, difficulty or "Original by", category and time.
 * In a shop, `offer` ({ price, deliveryDays }) adds the crocheter's price, and `shopHandle`
 * opens the design in that shop (with its price and request button). `saved` fills the heart
 * whatever the account's list says. `sizes` is how wide the cover is, if not as in the library.
 */
export function DesignCard({
  design,
  eager = false,
  librarySearch = '',
  offer,
  shopHandle,
  saved,
  sizes = '(min-width: 1120px) 270px, (min-width: 640px) 45vw, 92vw',
}) {
  const time = hours(design.estimatedHours);
  return (
    // The lift is on the frame, so the heart moves with the card.
    <div className="group relative grid transition-transform motion-safe:hover:-translate-y-0.5">
      <Link
        to={
          shopHandle
            ? `/designs/${design.slug}?shop=${encodeURIComponent(shopHandle)}`
            : `/designs/${design.slug}`
        }
        state={librarySearch ? { librarySearch } : undefined}
        className={`${CARD} text-ink no-underline transition group-hover:border-accent group-hover:shadow-lift focus-visible:border-accent`}
      >
        <div className="aspect-[4/3] overflow-hidden rounded-md bg-sunk">
          {design.cover && (
            <img
              src={imageUrl(design.cover.url, { width: 480, height: 360 })}
              srcSet={imageSrcSet(design.cover.url, [320, 480, 720], 0.75)}
              sizes={sizes}
              // The title is right below; the design page uses the real description.
              alt=""
              width="480"
              height="360"
              loading={eager ? 'eager' : 'lazy'}
              fetchPriority={eager ? 'high' : undefined}
              decoding="async"
              className="size-full object-cover"
            />
          )}
        </div>
        <div className="grid gap-1.5 px-1.5 pt-2.5 pb-1.5">
          <h3 className="text-[1.02rem] leading-snug">{design.title}</h3>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted">
            {design.original ? (
              <Chip tone="info">Original by {design.original.name}</Chip>
            ) : (
              <Difficulty level={design.difficulty} />
            )}
            {design.category && (
              <span>
                {!design.original && design.difficulty && <span aria-hidden="true">· </span>}
                {design.category.name}
              </span>
            )}
            {time && (
              <span>
                <span aria-hidden="true">· </span>
                {time}
              </span>
            )}
          </div>
          {offer && (
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="font-display text-[1.1rem] font-semibold tabular-nums">
                {formatRupees(offer.price)}
              </span>
              <span className="text-[12.5px] text-muted">
                Ready in {offer.deliveryDays} {offer.deliveryDays === 1 ? 'day' : 'days'}
              </span>
            </div>
          )}
        </div>
      </Link>
      {/* Next to the link, not inside it: a button can't be nested in a link. */}
      <FavouriteButton design={design} saved={saved} className="absolute top-4 right-4" />
    </div>
  );
}

export function DesignCardSkeleton() {
  return (
    <div aria-hidden="true" className={CARD}>
      <div className="aspect-[4/3] animate-pulse rounded-md bg-sunk motion-reduce:animate-none" />
      <div className="grid gap-2 px-1.5 pt-3 pb-2">
        <div className="h-4 w-3/4 animate-pulse rounded bg-sunk motion-reduce:animate-none" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-sunk motion-reduce:animate-none" />
      </div>
    </div>
  );
}
