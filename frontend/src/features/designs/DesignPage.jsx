import { Link, useLocation, useParams } from 'react-router';
import { Alert, Button, Chip, Spinner } from '@/components/ui/index.js';
import { DESIGN_STATUS, DIFFICULTY } from '@/components/ui/chipLabels.js';
import { useAuth } from '@/features/auth/useAuth.js';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { DesignActions } from './DesignActions.jsx';
import { useGetDesignQuery } from './designsApi.js';
import { ImageCarousel } from './ImageCarousel.jsx';

const formatHours = (h) =>
  h == null ? null : h < 1 ? `About ${Math.round(h * 60)} minutes` : `About ${h} hours`;

function Facts({ design }) {
  const rows = [
    ['Yarn weight', design.yarnWeight],
    ['Hook', design.hookSize],
    ['Time', formatHours(design.estimatedHours)],
    ['Finished size', design.finishedSize],
    ['Terms', design.terminology && `${design.terminology} crochet terms`],
  ].filter(([, v]) => v);
  if (!rows.length) return null;
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-[14.5px]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Materials({ items }) {
  if (!items?.length) return null;
  return (
    <section aria-labelledby="materials" className="grid gap-2">
      <h2 id="materials" className="text-[1.05rem]">
        Materials
      </h2>
      <ul className="grid gap-1.5 text-[14.5px]">
        {items.map((m) => (
          <li key={m.item} className="flex justify-between gap-4 border-b border-line pb-1.5">
            <span>{m.item}</span>
            {m.quantity && <span className="shrink-0 text-muted">{m.quantity}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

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
