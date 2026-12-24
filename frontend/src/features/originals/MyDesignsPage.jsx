import { useState } from 'react';
import { Link } from 'react-router';
import {
  ApprovedBadge,
  Letter,
  PatternPage,
  ScallopEdge,
  Sketchbook,
  YarnBall,
} from '@/components/art/index.js';
import { YARN_TINTS, yarnFor } from '@/components/art/yarnColors.js';
import {
  Alert,
  Button,
  CardRowsSkeleton,
  Chip,
  LoadError,
  Modal,
  StatusChip,
  useToast,
} from '@/components/ui/index.js';
import { imageUrl } from '@/utils/cloudinary.js';
import { cn } from '@/utils/cn.js';
import { formatRupees } from '@/utils/money.js';
import { libraryState } from './originalForm.js';
import { useListMyDesignsQuery, useShareMyDesignMutation } from './originalsApi.js';

const canShare = (d) =>
  d.status === 'published' && d.visibility === 'shop' && ['none', 'rejected'].includes(d.review);

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-[18px] gap-y-7';

/** A place on the pattern shelf. The boards of a row join up under its cards. */
function OnShelf({ children }) {
  return (
    <li className="relative grid pb-3">
      {children}
      <span aria-hidden="true" className="absolute -inset-x-[9px] bottom-0 h-2.5 bg-stitch" />
    </li>
  );
}

/** What the admin said, easy to notice in a row of cards. */
function AdminNote({ tone, children }) {
  return (
    <p
      className={cn(
        'flex items-start gap-2 rounded-md px-2.5 py-2 text-[13.5px]',
        tone === 'bad' ? 'bg-bad-soft text-bad' : 'bg-warn-soft text-ink',
      )}
    >
      <Letter className="mt-0.5 h-4 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

function MyDesignCard({ design: d, onShare }) {
  const lib = libraryState(d);
  const headingId = `mine-${d.id}`;
  const color = yarnFor(d.id);
  return (
    <article
      aria-labelledby={headingId}
      className="stitched flex flex-col rounded-t-card border border-b-0 border-line bg-surface p-2.5"
    >
      <div
        className={cn(
          'grid aspect-[4/3] place-items-center overflow-hidden rounded-md',
          YARN_TINTS[color].bg,
        )}
      >
        {d.cover ? (
          <img
            src={imageUrl(d.cover.url, { width: 480, height: 360 })}
            alt=""
            width="480"
            height="360"
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <YarnBall color={color} className="h-20" />
        )}
      </div>
      {d.review === 'approved' && d.visibility === 'library' && (
        <ApprovedBadge className="absolute top-1 right-3 h-18" />
      )}
      <div className="grid flex-1 content-start gap-2 px-1.5 pt-3 pb-2">
        <h2 id={headingId} className="text-[1.05rem] leading-snug">
          <Link to={`/shop/designs/${d.id}/edit`} className="text-ink no-underline hover:underline">
            {d.title}
          </Link>
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {d.status !== 'published' && <StatusChip kind="design" value={d.status} />}
          <Chip tone={lib.tone}>{lib.label}</Chip>
          <Chip>{d.patternPrivate ? '🔒 Pattern private' : 'Pattern shared'}</Chip>
        </div>
        <p className="text-[13.5px] text-muted">
          {[
            d.category?.name,
            d.price != null && formatRupees(d.price),
            d.deliveryDays != null && `ready in ${d.deliveryDays} days`,
            !d.inShop && d.status === 'published' && 'hidden in your shop',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {d.status === 'hidden' && (
          <AdminNote tone="bad">
            Hidden by an admin{d.hidden?.reason ? `: “${d.hidden.reason}”` : ''}
          </AdminNote>
        )}
        {d.review === 'rejected' && d.reviewReason && (
          <AdminNote>Admin: “{d.reviewReason}”</AdminNote>
        )}
      </div>
      <div className="flex flex-wrap gap-2 px-1.5 pb-2.5 empty:hidden">
        {d.status !== 'hidden' && (
          <Button as={Link} size="sm" to={`/shop/designs/${d.id}/edit`}>
            Edit
          </Button>
        )}
        {d.status === 'published' && (
          <Button as={Link} size="sm" variant="ghost" to={`/designs/${d.slug}`}>
            View
          </Button>
        )}
        {canShare(d) && (
          <Button size="sm" onClick={() => onShare(d)}>
            Share with library
          </Button>
        )}
      </div>
    </article>
  );
}

function NewDesignCard() {
  return (
    <Link
      to="/shop/designs/new"
      className="group flex items-center justify-center gap-4 rounded-t-card border-[1.5px] border-b-0 border-dashed border-stitch bg-surface p-5 text-ink no-underline hover:border-accent sm:min-h-60 sm:flex-col"
    >
      <PatternPage className="h-20 transition-transform motion-safe:group-hover:-rotate-3 sm:h-32" />
      <span className="font-display text-[1.1rem] font-semibold text-accent">+ New design</span>
    </Link>
  );
}

function Empty() {
  return (
    <div className="stitched grid justify-items-center gap-3 rounded-panel border border-line bg-surface px-5 py-10 text-center">
      <Sketchbook className="h-32" />
      <h2 className="text-[1.25rem]">No designs of your own yet.</h2>
      <p className="max-w-[46ch] text-[14px] text-muted">
        Start with a photo and a price. You can add your video and pattern now or later.
      </p>
      <Button as={Link} to="/shop/designs/new" variant="primary" className="mt-1">
        + New design
      </Button>
    </div>
  );
}

function ShareDialog({ design, onClose }) {
  const toast = useToast();
  const [share, { isLoading, error, reset }] = useShareMyDesignMutation();
  const confirm = async () => {
    try {
      await share({ id: design.id }).unwrap();
      toast('Sent to the admin for review');
      onClose();
    } catch {
      // Shown in the dialog.
    }
  };
  return (
    <Modal
      open
      onClose={() => {
        reset();
        onClose();
      }}
      dismissible={!isLoading}
      title={`Share “${design.title}” with the library?`}
      description="An admin checks it first. Once approved, other crocheters can offer it in their shops, always credited to you, and they see its video and pattern."
      footer={
        <>
          <Button onClick={onClose} disabled={isLoading}>
            Not now
          </Button>
          <Button variant="primary" loading={isLoading} onClick={confirm}>
            Send for review
          </Button>
        </>
      }
    >
      {error && <Alert>{error.message ?? 'Couldn’t send it for review. Try again.'}</Alert>}
    </Modal>
  );
}

/** /shop/designs: the crocheter's own designs with where each one shows. */
export default function MyDesignsPage() {
  const { data: designs = [], isLoading, isError, error, refetch } = useListMyDesignsQuery();
  const [sharing, setSharing] = useState(null);

  return (
    <section className="grid grid-cols-1 gap-5">
      <title>My designs · Loopbook</title>
      <div>
        <header className="grid gap-1 rounded-t-panel bg-butter bg-stitches px-4 pt-5 pb-4 sm:px-7 sm:pt-6">
          <h1 className="text-[clamp(1.6rem,3vw,2rem)]">My designs</h1>
          <p className="text-muted">
            Designs you invented. Patterns stay private unless you share them.
          </p>
        </header>
        <ScallopEdge className="text-butter" />
      </div>

      {isError ? (
        <LoadError error={error} onRetry={refetch} fallback={'Couldn’t load your designs.'} />
      ) : isLoading ? (
        <CardRowsSkeleton label="Loading your designs" />
      ) : designs.length === 0 ? (
        <Empty />
      ) : (
        <ul aria-label="Your designs" className={GRID}>
          <OnShelf>
            <NewDesignCard />
          </OnShelf>
          {designs.map((d) => (
            <OnShelf key={d.id}>
              <MyDesignCard design={d} onShare={setSharing} />
            </OnShelf>
          ))}
        </ul>
      )}

      {sharing && <ShareDialog design={sharing} onClose={() => setSharing(null)} />}
    </section>
  );
}
