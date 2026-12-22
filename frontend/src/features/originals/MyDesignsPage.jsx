import { useState } from 'react';
import { Link } from 'react-router';
import {
  Alert,
  Button,
  Chip,
  Modal,
  Spinner,
  StatusChip,
  useToast,
} from '@/components/ui/index.js';
import { imageUrl } from '@/utils/cloudinary.js';
import { formatRupees } from '@/utils/money.js';
import { libraryState } from './originalForm.js';
import { useListMyDesignsQuery, useShareMyDesignMutation } from './originalsApi.js';

const canShare = (d) =>
  d.status === 'published' && d.visibility === 'shop' && ['none', 'rejected'].includes(d.review);

function DesignRow({ design: d, onShare }) {
  const lib = libraryState(d);
  const headingId = `mine-${d.id}`;
  return (
    <article
      aria-labelledby={headingId}
      className="grid gap-3 rounded-panel border border-line bg-surface p-4 sm:grid-cols-[auto_1fr_auto]"
    >
      <div className="size-16 shrink-0 overflow-hidden rounded-md bg-sunk sm:size-[72px]">
        {d.cover && (
          <img
            src={imageUrl(d.cover.url, { width: 144, height: 144 })}
            alt=""
            width="72"
            height="72"
            className="size-full object-cover"
          />
        )}
      </div>
      <div className="grid min-w-0 content-start gap-1.5">
        <h2 id={headingId} className="text-[1.02rem]">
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
          <p className="text-[13.5px] text-bad">
            Hidden by an admin{d.hidden?.reason ? `: “${d.hidden.reason}”` : ''}
          </p>
        )}
        {d.review === 'rejected' && d.reviewReason && (
          <p className="text-[13.5px] text-muted">Admin: “{d.reviewReason}”</p>
        )}
      </div>
      <div className="flex flex-wrap content-start items-start gap-2 sm:max-w-[240px] sm:justify-end">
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
    <section className="grid gap-5">
      <title>My designs · Loopbook</title>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-[1.6rem]">My designs</h1>
          <p className="text-muted">
            Designs you invented. Patterns stay private unless you share them.
          </p>
        </div>
        <Button as={Link} to="/shop/designs/new" variant="primary">
          + New design
        </Button>
      </div>

      {isError ? (
        <Alert>
          <span className="flex flex-wrap items-center justify-between gap-3">
            {error?.message ?? 'Couldn’t load your designs.'}
            <Button size="sm" onClick={refetch}>
              Try again
            </Button>
          </span>
        </Alert>
      ) : isLoading ? (
        <div className="grid min-h-[30vh] place-items-center text-muted">
          <Spinner className="size-6" label="Loading your designs" />
        </div>
      ) : designs.length === 0 ? (
        <p className="rounded-panel border border-dashed border-line px-4 py-12 text-center text-muted">
          No designs of your own yet. Add one with photos, a price and, if you like, your video and
          pattern.
        </p>
      ) : (
        <div className="grid gap-3">
          {designs.map((d) => (
            <DesignRow key={d.id} design={d} onShare={setSharing} />
          ))}
        </div>
      )}

      {sharing && <ShareDialog design={sharing} onClose={() => setSharing(null)} />}
    </section>
  );
}
