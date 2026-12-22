import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Alert, Button, Chip, Spinner, StatusChip, useToast } from '@/components/ui/index.js';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { imageUrl } from '@/utils/cloudinary.js';
import { cn } from '@/utils/cn.js';
import { formatDate } from '@/utils/date.js';
import { ApproveDialog, RejectDialog } from './ReviewDialogs.jsx';
import { useDecideReviewMutation, useListReviewsQuery } from './reviewsApi.js';

const TABS = [
  { value: 'pending', label: 'Waiting' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Not approved' },
];
const readTab = (v) => (TABS.some((t) => t.value === v) ? v : 'pending');

const EMPTY = {
  pending: 'Nothing waiting. Designs crocheters share with the library show up here.',
  approved: 'No approved designs yet.',
  rejected: 'No rejected designs.',
};

const pill = (on) =>
  cn(
    'rounded-full border px-3.5 py-1.5 text-[13.5px] font-medium whitespace-nowrap',
    on ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-muted hover:text-ink',
  );

function Facts({ design: d }) {
  const facts = [
    d.category?.name,
    d.difficulty && <StatusChip key="d" kind="difficulty" value={d.difficulty} />,
    d.estimatedHours != null && `${d.estimatedHours} h`,
  ].filter(Boolean);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-muted">
      {facts.map((f, i) => (
        <span key={i} className="contents">
          {i > 0 && <span aria-hidden="true">·</span>}
          {f}
        </span>
      ))}
    </div>
  );
}

function ReviewCard({ design: d, onApprove, onReject }) {
  const headingId = `review-${d.id}`;
  const owner = d.owner;
  return (
    <article
      aria-labelledby={headingId}
      className="grid gap-4 rounded-panel border border-line bg-surface p-4 sm:grid-cols-[120px_1fr]"
    >
      <div className="aspect-square w-full max-w-[160px] overflow-hidden rounded-card bg-sunk sm:max-w-none">
        {d.cover && (
          <img
            src={imageUrl(d.cover.url, { width: 240, height: 240 })}
            alt={d.cover.alt ?? ''}
            width="120"
            height="120"
            className="size-full object-cover"
          />
        )}
      </div>
      <div className="grid min-w-0 content-start gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id={headingId} className="text-[1.1rem]">
            {d.title}
          </h2>
          {d.review === 'approved' && <Chip tone="accent">In the library</Chip>}
          {d.review === 'rejected' && <Chip tone="bad">Not approved</Chip>}
        </div>
        {owner && (
          <p className="text-[13.5px]">
            Original by <b>{owner.name}</b>
            {owner.handle && (
              <>
                {' · '}
                <Link to={`/c/${owner.handle}`} className="text-accent underline">
                  their shop
                </Link>
              </>
            )}
            {owner.email && <span className="text-muted"> · {owner.email}</span>}
          </p>
        )}
        <Facts design={d} />
        {d.description && (
          <p className="line-clamp-3 text-[14px] whitespace-pre-line">{d.description}</p>
        )}
        <p className="text-[13.5px] text-muted">
          {d.hasVideo ? 'Video' : 'No video'} ·{' '}
          {d.sections.length ? `Pattern: ${d.sections.join(', ')}` : 'No written pattern'}
        </p>
        <p className="text-[12.5px] text-muted">
          {d.review === 'pending'
            ? `Shared ${formatDate(d.submittedAt)}`
            : `${d.review === 'approved' ? 'Approved' : 'Rejected'} ${formatDate(d.reviewedAt)}${d.reviewedBy ? ` by ${d.reviewedBy.name}` : ''}`}
        </p>
        {d.review === 'rejected' && d.reviewReason && (
          <p className="text-[13.5px]">Reason: “{d.reviewReason}”</p>
        )}
        <div className="mt-1 flex flex-wrap gap-2">
          <Button as={Link} size="sm" to={`/designs/${d.slug}`}>
            Design page
          </Button>
          <Button as={Link} size="sm" to={`/designs/${d.slug}/kit`}>
            Video and pattern
          </Button>
          {d.review === 'pending' && (
            <>
              <Button size="sm" variant="primary" onClick={() => onApprove(d)}>
                Approve
              </Button>
              <Button size="sm" variant="danger" onClick={() => onReject(d)}>
                Reject
              </Button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

/** /admin/reviews: originals crocheters shared with the library, to approve or reject. */
export default function AdminReviewsPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = readTab(params.get('review'));
  const pageNo = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const { data, isLoading, isFetching, isError, error, refetch } = useListReviewsQuery({
    review: tab,
    page: pageNo,
  });
  const [decide] = useDecideReviewMutation();
  const [dialog, setDialog] = useState(null); // { kind: 'approve' | 'reject', design }

  const items = data?.items ?? [];
  const total = data?.page?.total;

  /** Sends the decision. Returns a message for the dialog, or null when done. */
  const send = async (design, body, onFields) => {
    try {
      await decide({ id: design.id, ...body }).unwrap();
      toast(
        body.decision === 'approve'
          ? `“${design.title}” is in the library now`
          : `Rejected. ${design.owner?.name ?? 'The maker'} sees your reason.`,
      );
      setDialog(null);
      return null;
    } catch (err) {
      if (err?.status === 409 || err?.status === 404) {
        toast(err.message, { tone: 'error' });
        setDialog(null);
        return null;
      }
      if (onFields?.(err?.fields)) return null;
      return err?.message ?? 'Couldn’t save the decision. Try again.';
    }
  };

  return (
    <section className="grid gap-5">
      <title>Reviews · Admin · Loopbook</title>
      <div className="grid gap-1">
        <h1 className="text-[1.6rem]">Review queue</h1>
        <p className="text-muted">
          Crocheters’ own designs they want in the library. Oldest first. Check the photos, the
          details and the pattern before approving.
        </p>
      </div>

      <div role="group" aria-label="Review state" className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={tab === t.value}
            onClick={() => setParams(t.value === 'pending' ? {} : { review: t.value })}
            className={pill(tab === t.value)}
          >
            {t.label}
            {tab === t.value && total != null && ` (${total})`}
          </button>
        ))}
      </div>

      {isError ? (
        <Alert>
          <span className="flex flex-wrap items-center justify-between gap-3">
            {error?.message ?? 'Couldn’t load the review queue.'}
            <Button size="sm" onClick={refetch}>
              Try again
            </Button>
          </span>
        </Alert>
      ) : isLoading ? (
        <div className="grid min-h-[30vh] place-items-center text-muted">
          <Spinner className="size-6" label="Loading the review queue" />
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-panel border border-dashed border-line px-4 py-12 text-center text-muted">
          {EMPTY[tab]}
        </p>
      ) : (
        <div className={cn('grid gap-3', isFetching && 'opacity-70')} aria-busy={isFetching}>
          {items.map((d) => (
            <ReviewCard
              key={d.id}
              design={d}
              onApprove={(design) => setDialog({ kind: 'approve', design })}
              onReject={(design) => setDialog({ kind: 'reject', design })}
            />
          ))}
        </div>
      )}

      <Pagination
        filters={{ tab, page: pageNo }}
        pages={data?.page?.pages}
        toSearch={({ tab: t, page }) => {
          const p = new URLSearchParams();
          if (t !== 'pending') p.set('review', t);
          if (page > 1) p.set('page', String(page));
          const s = p.toString();
          return s ? `?${s}` : '';
        }}
      />

      {dialog?.kind === 'approve' && (
        <ApproveDialog
          design={dialog.design}
          onClose={() => setDialog(null)}
          onSubmit={(body) => send(dialog.design, body)}
        />
      )}
      {dialog?.kind === 'reject' && (
        <RejectDialog
          design={dialog.design}
          onClose={() => setDialog(null)}
          onSubmit={(body, onFields) => send(dialog.design, body, onFields)}
        />
      )}
    </section>
  );
}
