import { Link, useLocation, useParams } from 'react-router';
import { Alert, Button, Chip, Spinner } from '@/components/ui/index.js';
import { DESIGN_STATUS, DIFFICULTY } from '@/components/ui/chipLabels.js';
import { useAuth } from '@/features/auth/useAuth.js';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { DesignActions } from './DesignActions.jsx';
import { Facts, Materials } from './DesignFacts.jsx';
import { useGetDesignQuery } from './designsApi.js';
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

function BackLink() {
  const { state } = useLocation();
  // Opened from a crocheter's shop: go back there, not to the library.
  const shop = state?.fromShop;
  if (typeof shop?.handle === 'string' && typeof shop?.name === 'string') {
    return (
      <Button as={Link} to={`/c/${encodeURIComponent(shop.handle)}`} size="sm" className="mb-5">
        ← {shop.name}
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
export default function DesignPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data: design, isLoading, isError, error, refetch } = useGetDesignQuery(slug);

  if (isLoading) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-muted">
        <Spinner className="size-6" label="Loading the design" />
      </div>
    );
  }
  if (isError && error?.status === 404) return <NotFoundPage />;
  if (isError) {
    return (
      <>
        <BackLink />
        <Alert>
          <span className="flex flex-wrap items-center justify-between gap-3">
            {error?.message ?? 'Something went wrong.'}
            <Button size="sm" onClick={refetch}>
              Try again
            </Button>
          </span>
        </Alert>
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
      <BackLink />
      <article className="grid items-start gap-8 md:grid-cols-[minmax(0,520px)_1fr]">
        <ImageCarousel images={design.images ?? []} title={design.title} />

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
            <h1 className="text-[clamp(1.6rem,3.4vw,2.3rem)]">{design.title}</h1>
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
          <DesignActions design={design} user={user} />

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
