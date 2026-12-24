import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { Alert, Button, Chip, LoadError, LoadingShape, Skeleton } from '@/components/ui/index.js';
import { DESIGN_STATUS, DIFFICULTY } from '@/components/ui/chipLabels.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { FavouriteButton } from '@/features/favourites/FavouriteButton.jsx';
import { ShopOffer } from '@/features/requests/ShopOffer.jsx';
import { useGetShopQuery } from '@/features/shops/shopsApi.js';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { DesignActions } from './DesignActions.jsx';
import { Facts, Materials } from './DesignFacts.jsx';
import { useGetDesignQuery } from './designsApi.js';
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
    <section aria-labelledby="kit" className="grid gap-2 rounded-card border border-line p-4">
      <h2 id="kit" className="text-[1.05rem]">
        In the make kit
      </h2>
      <ul className="grid list-disc gap-1 pl-5 text-[14.5px] text-muted">
        {parts.map((p) => (
          <li key={p}>{p}</li>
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
      <Button as={Link} to={`/c/${encodeURIComponent(shop.handle)}`} size="sm" className="mb-5">
        ← {shop.displayName}
      </Button>
    );
  }
  // Cards pass the library's filters along, so going back keeps them.
  const search = typeof state?.librarySearch === 'string' ? state.librarySearch : '';
  return (
    <Button as={Link} to={`/designs${search}`} size="sm" className="mb-5">
      ← Design library
    </Button>
  );
}

/** /designs/:slug */
/** The design page's shape while it loads: photo on the left, details on the right. */
function DesignPageSkeleton() {
  return (
    <LoadingShape
      label="Loading the design"
      className="grid items-start gap-8 md:grid-cols-[minmax(0,520px)_1fr]"
    >
      <Skeleton className="aspect-[4/3] w-full rounded-card" />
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
        <BackLink shop={shop} />
        <LoadError error={error} onRetry={refetch} />
      </>
    );
  }

  const level = DIFFICULTY[design.difficulty];
  const status = design.status !== 'published' && DESIGN_STATUS[design.status];
  const canMake = user?.role === 'crocheter' || user?.role === 'admin';

  return (
    <>
      <title>{`${design.title} · Loopbook`}</title>
      <meta name="description" content={design.description?.slice(0, 160)} />
      <BackLink shop={shop} />
      <article className="grid items-start gap-8 md:grid-cols-[minmax(0,520px)_1fr]">
        <div className="grid min-w-0 gap-5">
          <ImageCarousel images={design.images ?? []} title={design.title} />
          {design.clip && (
            <FinishedClip clip={design.clip} title={design.title} credit={design.credit} />
          )}
        </div>

        <div className="grid gap-5">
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
            <div className="flex flex-wrap gap-2">
              {status && <Chip tone={status.tone}>{status.label}</Chip>}
              {design.original && <Chip tone="info">Original by {design.original.name}</Chip>}
              {level && <Chip tone={level.tone}>{level.label}</Chip>}
            </div>
          </header>

          {design.description && (
            <p className="max-w-[60ch] whitespace-pre-line text-ink/90">{design.description}</p>
          )}

          <Facts design={design} />
          <Materials items={design.materials} />
          {canMake && design.kit && <KitPreview kit={design.kit} />}
          {offer && <ShopOffer shop={shop} offer={offer} design={design} />}
          {/* Customers in a shop only need the request button. */}
          {!(offer && user?.role !== 'crocheter' && user?.role !== 'admin') && (
            <DesignActions design={design} user={user} />
          )}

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
      </article>
    </>
  );
}
