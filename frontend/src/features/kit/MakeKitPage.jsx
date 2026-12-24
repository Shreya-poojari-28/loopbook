import { Link, useParams, useSearchParams } from 'react-router';
import {
  PatternPage,
  ScallopEdge,
  SewingButton,
  StitchMarker,
  YarnAndHook,
} from '@/components/art/index.js';
import { Alert, Button, Chip, Spinner } from '@/components/ui/index.js';
import { DIFFICULTY } from '@/components/ui/chipLabels.js';
import { Facts, Materials } from '@/features/designs/DesignFacts.jsx';
import { Difficulty } from '@/features/designs/Difficulty.jsx';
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

/** Everything to put on the table first: hook, yarn and materials, in a wooden tray. */
function ToolTray({ kit }) {
  return (
    <section
      aria-labelledby="tools"
      className="grid gap-3 rounded-panel border border-stitch bg-peach p-3 sm:p-4"
    >
      <div className="flex items-end justify-between gap-3 px-1">
        <h2 id="tools" className="self-center text-[1.15rem]">
          Tool tray
        </h2>
        <div aria-hidden="true" className="flex items-end gap-2">
          <SewingButton className="h-7" />
          <StitchMarker className="h-10" />
          <YarnAndHook className="h-14" />
        </div>
      </div>
      <div className="grid gap-5 rounded-card border border-stitch bg-surface p-4">
        <Facts design={kit} />
        <Materials items={kit.materials} headingId="kit-materials" />
      </div>
    </section>
  );
}

function Kit({ kit, requestId }) {
  const tracker = useRowTracker({ kit, requestId });
  const sync = useVideoSync();

  return (
    <>
      <title>{`Make kit: ${kit.title} · Loopbook`}</title>
      <meta name="robots" content="noindex" />
      <BackLink slug={kit.slug} />
      <div className="mb-6">
        <header className="flex items-center justify-between gap-4 rounded-t-panel bg-butter bg-stitches px-4 pt-5 pb-4 sm:px-7 sm:pt-6">
          <div className="grid min-w-0 gap-2">
            <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">
              Pattern booklet
            </p>
            <h1 className="text-[clamp(1.6rem,3.4vw,2.3rem)] wrap-anywhere">{kit.title}</h1>
            <div className="flex flex-wrap items-center gap-2 text-[14px]">
              {DIFFICULTY[kit.difficulty] && (
                <span className="rounded-full border border-stitch bg-surface px-3 py-0.5">
                  <Difficulty level={kit.difficulty} />
                </span>
              )}
              {kit.original && <Chip tone="info">Original by {kit.original.name}</Chip>}
              {kit.patternPrivate && <Chip>Private pattern</Chip>}
            </div>
          </div>
          <PatternPage className="h-20 shrink-0 sm:h-28" />
        </header>
        <ScallopEdge className="text-butter" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="grid min-w-0 grid-cols-1 gap-6">
          {kit.video ? (
            <VideoPlayer video={kit.video} title={kit.title} credit={kit.credit} sync={sync} />
          ) : (
            <p className="rounded-card border-2 border-dashed border-stitch px-4 py-6 text-center text-muted">
              This design has no video tutorial. The written pattern has everything you need.
            </p>
          )}
          <ToolTray kit={kit} />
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
