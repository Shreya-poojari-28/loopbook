import { Link } from 'react-router';
import { YarnBall } from '@/components/art/index.js';
import { YARN_TINTS, yarnFor } from '@/components/art/yarnColors.js';
import { Button, Chip, StatusChip } from '@/components/ui/index.js';
import { RequestProgress } from '@/features/requests/RequestProgress.jsx';
import { budgetText } from '@/features/requests/trackingText.js';
import { imageUrl } from '@/utils/cloudinary.js';
import { cn } from '@/utils/cn.js';
import { formatDate } from '@/utils/date.js';
import { formatRupees } from '@/utils/money.js';
import { ACTIVE, MAKING, NEXT_STEP } from './inboxText.js';

function Thumb({ request }) {
  const image = request.design?.cover ?? request.custom?.references?.[0] ?? null;
  const color = yarnFor(request.id);
  return (
    <div
      className={cn(
        'grid size-20 shrink-0 place-items-center overflow-hidden rounded-card sm:size-28',
        YARN_TINTS[color].bg,
      )}
    >
      {image ? (
        <img
          src={imageUrl(image.url, { width: 224, height: 224 })}
          alt=""
          width="112"
          height="112"
          className="size-full object-cover"
        />
      ) : (
        <YarnBall color={color} className="h-12 sm:h-16" />
      )}
    </div>
  );
}

function Details({ request }) {
  if (request.type === 'custom') {
    const c = request.custom ?? {};
    const budget = budgetText(c.budgetMin, c.budgetMax, formatRupees);
    const facts = [
      c.size,
      c.colours,
      budget && `budget ${budget}`,
      c.neededBy && `needed by ${formatDate(c.neededBy)}`,
    ].filter(Boolean);
    return (
      <>
        {c.description && (
          <p className="line-clamp-3 text-[14px] whitespace-pre-line">{c.description}</p>
        )}
        {c.references?.length > 0 && (
          <ul aria-label="Reference photos" className="flex flex-wrap gap-1.5">
            {c.references.map((ref, i) => (
              <li key={ref.url}>
                <a href={ref.url} target="_blank" rel="noopener noreferrer">
                  <img
                    src={imageUrl(ref.url, { width: 96, height: 96 })}
                    alt={ref.alt || `Reference photo ${i + 1}`}
                    width="48"
                    height="48"
                    className="size-12 rounded-md object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
        {c.link && (
          <a
            href={c.link}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="text-[13.5px] break-all"
          >
            {c.link}
          </a>
        )}
        {(facts.length > 0 || request.price != null) && (
          <p className="text-[13.5px] text-muted">
            {facts.join(' · ')}
            {request.price != null && (
              <>
                {facts.length > 0 && ' · '}
                <b className="text-ink">agreed {formatRupees(request.price)}</b>
              </>
            )}
          </p>
        )}
      </>
    );
  }
  const o = request.options ?? {};
  const facts = [o.colour, o.size, request.price != null && formatRupees(request.price)].filter(
    Boolean,
  );
  return (
    <>
      {facts.length > 0 && <p className="text-[13.5px] text-muted">{facts.join(' · ')}</p>}
      {o.notes && <p className="text-[13.5px]">“{o.notes}”</p>}
    </>
  );
}

function ChatButton({ customer }) {
  const url = customer.whatsappUrl ?? customer.instagramUrl;
  if (!url) return null;
  return (
    <Button
      as="a"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      size="sm"
      variant={customer.whatsappUrl ? 'whatsapp' : 'secondary'}
      aria-label={`Chat with ${customer.name} on ${customer.whatsappUrl ? 'WhatsApp' : 'Instagram'}`}
    >
      Chat
    </Button>
  );
}

/**
 * One request in the inbox: what was asked for, who asked, and the one next step for its
 * status (plus decline / cancel and a chat button). `onAction(request, action)` is called
 * with 'accept', 'accept-custom', 'decline', 'cancel' or a NEXT_STEP status.
 */
export function RequestCard({ request, busy, onAction }) {
  const custom = request.type === 'custom';
  const title = custom ? 'Custom request' : (request.design?.title ?? 'Design no longer available');
  const next = NEXT_STEP[request.status];
  const canCancel = request.allowedNext.includes('cancelled');
  const closedNote = ['declined', 'cancelled'].includes(request.status)
    ? [...request.timeline].reverse().find((t) => t.status === request.status)?.note
    : null;
  const headingId = `request-${request.id}`;

  return (
    <article
      aria-labelledby={headingId}
      className="stitched grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-panel border border-line bg-surface p-4 sm:p-5 md:grid-cols-[auto_minmax(0,1fr)_auto]"
    >
      <Thumb request={request} />
      <div className="grid min-w-0 content-start gap-1.5">
        <h2 id={headingId} className="flex flex-wrap items-center gap-2 text-[1.02rem]">
          {custom && <Chip tone="info">Custom</Chip>}
          {request.design && !custom ? (
            <Link
              to={`/designs/${request.design.slug}`}
              className="text-ink no-underline hover:underline"
            >
              {title}
            </Link>
          ) : (
            title
          )}
          <StatusChip kind="request" value={request.status} />
        </h2>
        <p className="text-[13.5px]">
          <b>{request.customer.name}</b>
          {request.customer.whatsapp && ` · WhatsApp +${request.customer.whatsapp}`}
          {request.customer.instagram && ` · Instagram @${request.customer.instagram}`}
        </p>
        <Details request={request} />
        {closedNote && <p className="text-[13.5px] text-muted">Your note: “{closedNote}”</p>}
        <p className="font-mono text-[12.5px] text-muted">
          RQ-{request.number} · {formatDate(request.createdAt)}
          {request.expectedBy &&
            MAKING.has(request.status) &&
            ` · due ${formatDate(request.expectedBy)}`}
        </p>
        {ACTIVE.has(request.status) && (
          <div className="mt-1 max-w-sm">
            <RequestProgress status={request.status} />
          </div>
        )}
      </div>
      <div className="col-span-2 flex flex-wrap content-start items-start gap-2 empty:hidden md:col-span-1 md:max-w-[220px] md:justify-end">
        {request.status === 'sent' && (
          <>
            <Button
              size="sm"
              variant="primary"
              loading={busy}
              onClick={() => onAction(request, custom ? 'accept-custom' : 'accept')}
            >
              {custom ? 'Accept with price' : 'Accept'}
            </Button>
            <Button size="sm" disabled={busy} onClick={() => onAction(request, 'decline')}>
              Decline
            </Button>
          </>
        )}
        {next && request.allowedNext.includes(next.status) && (
          <Button
            size="sm"
            variant="primary"
            loading={busy}
            onClick={() => onAction(request, next.status)}
          >
            {next.label}
          </Button>
        )}
        {!custom && request.design && MAKING.has(request.status) && (
          <Button
            as={Link}
            size="sm"
            to={`/designs/${request.design.slug}/kit?request=${request.id}`}
          >
            Make kit
          </Button>
        )}
        {custom && request.status === 'finished' && (
          <Button
            as={Link}
            size="sm"
            variant={request.madeDesign ? 'secondary' : 'primary'}
            to={
              request.madeDesign
                ? `/shop/designs/${request.madeDesign.id}/edit`
                : `/shop/designs/new?from=${request.id}`
            }
          >
            {request.madeDesign ? 'Open its design' : 'Turn into a design'}
          </Button>
        )}
        {!['declined', 'cancelled'].includes(request.status) && (
          <ChatButton customer={request.customer} />
        )}
        {canCancel && (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => onAction(request, 'cancel')}
          >
            Cancel order
          </Button>
        )}
      </div>
    </article>
  );
}
