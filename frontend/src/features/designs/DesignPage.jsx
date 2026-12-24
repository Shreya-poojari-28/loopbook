import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { YarnBall, YarnLabel } from '@/components/art/index.js';
import { Button, Chip, LoadError, LoadingShape, Skeleton } from '@/components/ui/index.js';
import { DESIGN_STATUS } from '@/components/ui/chipLabels.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { FavouriteButton } from '@/features/favourites/FavouriteButton.jsx';
import { ShopOffer } from '@/features/requests/ShopOffer.jsx';
import { useGetShopQuery, useListDesignShopsQuery } from '@/features/shops/shopsApi.js';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { formatRupees } from '@/utils/money.js';
import { DesignActions } from './DesignActions.jsx';
import { Facts, Materials } from './DesignFacts.jsx';
import { useGetDesignQuery } from './designsApi.js';
import { Difficulty } from './Difficulty.jsx';
import { FinishedClip } from './FinishedClip.jsx';
import { ImageCarousel } from './ImageCarousel.jsx';

/** What the make kit holds, for people who can open it. */
function KitPreview({ kit }) {
  const parts = [
    kit.hasVideo &&
      `Video tutorial${kit.chapters ? ` with ${kit.chapters} chapter${kit.chapters === 1 ? '' : 's'}` : ''}`,
    kit.rows > 0 &&
      `Written pattern: ${kit.rows} row${kit.rows === 1 ? '' : 's'} in ${kit.sections.length} part${kit.sections.length === 1 ? '' : 's'} (${kit.sections.join(', ')})`,
    kit.abbreviations > 0 && `${kit.abbreviations} stitch abbreviations explained`,
  ].filter(Boolean);
  if (!parts.length) return null;
  return (
    <section
      aria-labelledby="kit"
      className="stitched grid gap-2 rounded-card border border-line bg-surface p-5"
    >
      <h2 id="kit" className="text-[1.05rem]">
        In the make kit
      </h2>
      <ul className="grid gap-1.5 text-[14.5px] text-muted">
        {parts.map((p) => (
          <li key={p} className="flex items-start gap-2.5">
            <YarnBall color="mint" className="mt-0.5 h-4.5" />
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}

function BackLink({ shop }) {
  const { state } = useLocation();
  // Opened from a crocheter's shop: go back there, not to the library.
  if (shop) {
    return (
      <Button as={Link} to={`/c/${encodeURIComponent(shop.handle)}`} size="sm">
        ← {shop.displayName}
      </Button>
    );
  }
  // Cards pass the library's filters along, so going back keeps them.
  const search = typeof state?.librarySearch === 'string' ? state.librarySearch : '';
  return (
    <Button as={Link} to={`/designs${search}`} size="sm">
      ← Design library
    </Button>
  );
}

/** On a phone the photos push the price down, so this shows it at the top and jumps there. */
function PriceLink({ design, offer }) {
  const { data: shops } = useListDesignShopsQuery(design.slug, { skip: Boolean(offer) });
  const price = offer ? offer.price : shops?.[0]?.price; // cheapest first
  if (price == null) return null;
  const target = offer ? 'shop-offer' : 'makers';
  // Not a real visit to #…: that would lose the library's filters for the back link.
  const jump = (e) => {
    const heading = document.getElementById(target);
    if (!heading) return;
    e.preventDefault();
    heading.scrollIntoView?.();
    heading.focus({ preventScroll: true });
  };
  return (
    <a href={`#${target}`} onClick={jump} className="no-underline md:hidden">
      <YarnLabel>
        <span>{offer ? formatRupees(price) : `From ${formatRupees(price)}`}</span>
        <span className="font-sans text-[13px]">
          {offer && 'Request '}
          <span aria-hidden="true">↓</span>
        </span>
      </YarnLabel>
    </a>
  );
}

/** The design page's shape while it loads: photo on the left, details on the right. */
function DesignPageSkeleton() {
  return (
    <LoadingShape
      label="Loading the design"
      className="grid items-start gap-8 md:grid-cols-[minmax(0,12fr)_minmax(0,13fr)]"
    >
      <Skeleton className="aspect-square w-full rounded-card" />
      <div className="grid gap-4">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-3/4" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-2 h-11 w-48 rounded-md" />
      </div>
    </LoadingShape>
  );
}

/** /designs/:slug */
export default function DesignPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data: design, isLoading, isError, error, refetch } = useGetDesignQuery(slug);
  // ?shop=handle: opened from that crocheter's shop. If the shop doesn't (or no longer)
  // offer this design, the page is just the library page.
  const handle = useSearchParams()[0].get('shop');
  const { data: shopData, isLoading: shopLoading } = useGetShopQuery(handle, { skip: !handle });
  const shop = shopData && handle ? shopData : null;
  const offer = shop && design ? shop.designs.find((d) => d.id === design.id) : null;

  // Wait for the shop too, or a shared link would first offer other crocheters.
  if (isLoading || shopLoading) return <DesignPageSkeleton />;
  if (isError && error?.status === 404) return <NotFoundPage />;
  if (isError) {
    return (
      <>
        <div className="mb-5">
          <BackLink shop={shop} />
        </div>
        <LoadError error={error} onRetry={refetch} />
      </>
    );
  }

  const status = design.status !== 'published' && DESIGN_STATUS[design.status];
  const canMake = user?.role === 'crocheter' || user?.role === 'admin';

  return (
    <>
      <title>{`${design.title} · Loopbook`}</title>
      <meta name="description" content={design.description?.slice(0, 160)} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <BackLink shop={shop} />
        {(offer || !canMake) && <PriceLink design={design} offer={offer} />}
      </div>
      <article className="grid items-start gap-x-8 gap-y-6 md:grid-cols-[minmax(0,12fr)_minmax(0,13fr)] md:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          <ImageCarousel images={design.images ?? []} title={design.title} />
        </div>

        {/* Second, so on a phone the price and button come right after the photos. */}
        <div className="grid min-w-0 gap-6 md:col-start-2 md:row-span-2 md:row-start-1">
          <header className="grid gap-2.5">
            {design.category && (
              <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">
                <Link
                  to={`/designs?category=${design.category.slug}`}
                  className="text-muted no-underline hover:text-ink"
                >
                  {design.category.name}
                </Link>
              </p>
            )}
            <div className="flex items-start justify-between gap-3">
              <h1 className="min-w-0 text-[clamp(1.6rem,3.4vw,2.3rem)]">{design.title}</h1>
              {/* Only published designs can be saved. */}
              {!status && <FavouriteButton design={design} labelled className="mt-1 shrink-0" />}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[14px] text-muted">
              {status && <Chip tone={status.tone}>{status.label}</Chip>}
              {design.original && <Chip tone="info">Original by {design.original.name}</Chip>}
              <Difficulty level={design.difficulty} />
            </div>
          </header>

          {offer && <ShopOffer shop={shop} offer={offer} design={design} />}
          {/* Customers in a shop only need the request button. */}
          {!(offer && user?.role !== 'crocheter' && user?.role !== 'admin') && (
            <DesignActions design={design} user={user} />
          )}

          {design.description && (
            <p className="max-w-[60ch] wrap-anywhere whitespace-pre-line text-ink/90">
              {design.description}
            </p>
          )}

          <Facts design={design} />
          <Materials items={design.materials} title="What goes into it" />
          {canMake && design.kit && <KitPreview kit={design.kit} />}

          {design.tags?.length > 0 && (
            <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
              {design.tags.map((t) => (
                <li key={t}>
                  <Chip>#{t}</Chip>
                </li>
              ))}
            </ul>
          )}
        </div>

        {design.clip && (
          <div className="min-w-0 md:col-start-1 md:row-start-2">
            <FinishedClip clip={design.clip} title={design.title} credit={design.credit} />
          </div>
        )}
      </article>
    </>
  );
}
