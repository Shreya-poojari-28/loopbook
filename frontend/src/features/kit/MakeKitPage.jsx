import { Link, useParams, useSearchParams } from 'react-router';
import { Alert, Button, Chip, Spinner } from '@/components/ui/index.js';
import { DIFFICULTY } from '@/components/ui/chipLabels.js';
import { Facts, Materials } from '@/features/designs/DesignFacts.jsx';
import { useGetMakeKitQuery } from '@/features/designs/designsApi.js';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { PatternView } from './PatternView.jsx';
import { useRowTracker } from './useRowTracker.js';
import { useVideoSync } from './useVideoSync.js';
import { VideoPlayer } from './VideoPlayer.jsx';

function BackLink({ slug }) {
  return (
    <Link
      to={`/designs/${slug}`}
      className="mb-4 inline-block text-[14px] font-medium text-muted no-underline hover:text-ink"
    >
      ← Design
    </Link>
  );
}

function Problem({ slug, title, children, onRetry }) {
  return (
    <section className="grid justify-items-start gap-3">
      <title>{`${title} · Loopbook`}</title>
      <BackLink slug={slug} />
      <h1 className="text-[1.6rem]">{title}</h1>
      <Alert className="w-full">{children}</Alert>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </section>
  );
}

/**
 * /designs/:slug/kit: video with chapters, materials and the written pattern with a row
 * tracker. `?request=<id>` (from the inbox) saves ticks to that order as well.
 */
export default function MakeKitPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const requestId = params.get('request');
  const { data: kit, isLoading, isError, error, refetch } = useGetMakeKitQuery(slug);

  if (isLoading) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-muted">
        <Spinner className="size-6" label="Loading the make kit" />
      </div>
    );
  }
  if (isError && (error?.status === 404 || error?.code === 'VALIDATION_ERROR')) {
    return <NotFoundPage />;
  }
  if (isError && error?.code === 'PATTERN_PRIVATE') {
    return (
      <Problem slug={slug} title="This make kit is private">
        The maker keeps this pattern to themselves, so only they can open the make kit.
      </Problem>
    );
  }
  if (isError) {
    return (
      <Problem slug={slug} title="Make kit" onRetry={refetch}>
        {error?.message ?? 'Couldn’t load the make kit.'}
      </Problem>
    );
  }

  return <Kit kit={kit} requestId={/^[a-f0-9]{24}$/.test(requestId ?? '') ? requestId : null} />;
}

function Kit({ kit, requestId }) {
  const tracker = useRowTracker({ kit, requestId });
  const sync = useVideoSync();
  const level = DIFFICULTY[kit.difficulty];

  return (
    <>
      <title>{`Make kit: ${kit.title} · Loopbook`}</title>
      <meta name="robots" content="noindex" />
      <BackLink slug={kit.slug} />
      <header className="mb-6 grid gap-2">
        <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">Make kit</p>
        <h1 className="text-[clamp(1.6rem,3.4vw,2.3rem)]">{kit.title}</h1>
        <div className="flex flex-wrap gap-2">
          {kit.original && <Chip tone="info">Original by {kit.original.name}</Chip>}
          {level && <Chip tone={level.tone}>{level.label}</Chip>}
          {kit.patternPrivate && <Chip>Private pattern</Chip>}
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="grid gap-6">
          {kit.video ? (
            <VideoPlayer video={kit.video} title={kit.title} credit={kit.credit} sync={sync} />
          ) : (
            <p className="rounded-card border border-dashed border-line px-4 py-6 text-center text-muted">
              This design has no video tutorial. The written pattern has everything you need.
            </p>
          )}
          <div className="grid gap-4 rounded-card border border-line bg-surface p-4 sm:p-5">
            <Materials items={kit.materials} headingId="kit-materials" />
            <Facts design={kit} />
          </div>
        </div>
        <PatternView
          pattern={kit.pattern}
          terminology={kit.terminology}
          tracker={tracker}
          video={kit.video ? sync : null}
        />
      </div>
    </>
  );
}
