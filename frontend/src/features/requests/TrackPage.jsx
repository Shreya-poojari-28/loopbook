import { Link, useLocation, useParams } from 'react-router';
import {
  Alert,
  Button,
  LoadError,
  LoadingShape,
  Skeleton,
  StatusChip,
  useToast,
} from '@/components/ui/index.js';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { imageUrl } from '@/utils/cloudinary.js';
import { cn } from '@/utils/cn.js';
import { formatDate } from '@/utils/date.js';
import { formatRupees } from '@/utils/money.js';
import { useGetTrackingQuery } from './requestsApi.js';
import { budgetText, firstName, STEP_LABEL, stepHelp } from './trackingText.js';

function useCopy() {
  const toast = useToast();
  return async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${what} copied`);
    } catch {
      toast(`Couldn’t copy the ${what.toLowerCase()}. Select it and copy it instead.`, {
        tone: 'error',
      });
    }
  };
}

function ContactButtons({ contact, maker, size }) {
  const copy = useCopy();
  return (
    <div className="flex flex-wrap gap-2">
      {contact.whatsappUrl && (
        <Button
          as="a"
          href={contact.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="whatsapp"
          size={size}
        >
          Continue on WhatsApp
        </Button>
      )}
      {contact.instagramUrl && (
        <Button
          as="a"
          href={contact.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          size={size}
        >
          Message {maker} on Instagram
        </Button>
      )}
      {contact.message && (
        <Button size={size} onClick={() => copy(contact.message, 'Message')}>
          Copy message
        </Button>
      )}
    </div>
  );
}

/** Shown right after sending: the next step is messaging the maker. */
function SentBanner({ request, maker }) {
  const custom = request.type === 'custom';
  return (
    <section
      aria-labelledby="sent-banner"
      className="mb-6 grid gap-3 rounded-panel bg-accent-soft px-5 py-4"
    >
      <h2 id="sent-banner" className="text-accent">
        {custom ? 'Custom request' : 'Request'} sent to {maker}
      </h2>
      {request.contact ? (
        <>
          <p className="text-[14.5px]">
            Next, message {maker} so you can{' '}
            {custom ? 'agree the price and date' : 'confirm the details and how to pay'}. This
            message is ready to send:
          </p>
          <p className="max-w-[520px] rounded-[12px_12px_12px_4px] border border-line bg-surface px-3.5 py-3 text-[14px] whitespace-pre-line">
            {request.contact.message}
          </p>
          <ContactButtons contact={request.contact} maker={maker} />
        </>
      ) : (
        <p className="text-[14.5px]">{maker} will be in touch.</p>
      )}
    </section>
  );
}

function TrackingLink({ url }) {
  const copy = useCopy();
  const shown = url.replace(/^https?:\/\//, '');
  return (
    <div className="flex max-w-full items-center gap-2 rounded-card border border-line bg-surface py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 truncate text-[13px]">{shown}</code>
      <Button size="sm" onClick={() => copy(url, 'Tracking link')}>
        Copy link
      </Button>
    </div>
  );
}

function Steps({ request, maker }) {
  const custom = request.type === 'custom';
  return (
    <ol className="mt-2.5 grid">
      {request.steps.map((step, i) => (
        <li
          key={step.status}
          aria-current={step.current ? 'step' : undefined}
          className="relative grid grid-cols-[22px_1fr] gap-3 pb-4 last:pb-0"
        >
          {i < request.steps.length - 1 && (
            <span aria-hidden="true" className="absolute top-5 bottom-0 left-2.5 w-0.5 bg-line" />
          )}
          <span
            aria-hidden="true"
            className={cn(
              'relative z-[1] grid size-[22px] place-items-center rounded-full border-2 text-[12px]',
              step.done
                ? 'border-accent bg-accent text-accent-ink'
                : 'border-line bg-surface text-transparent',
              step.current && 'ring-4 ring-accent-soft',
            )}
          >
            {step.done && !step.current ? '✓' : ''}
          </span>
          <div className="grid gap-0.5">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <b className={cn(!step.done && 'font-medium text-muted')}>
                {STEP_LABEL[step.status]}
                {step.status === 'accepted' && custom ? ' with agreed price' : ''}
              </b>
              {step.at && <span className="text-[12.5px] text-muted">{formatDate(step.at)}</span>}
              <span className="sr-only">{step.done ? '(done)' : '(not yet)'}</span>
            </span>
            {step.current && (
              <span className="text-[13.5px] text-muted">
                {stepHelp(step.status, { maker, custom })}
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Closed({ request, maker }) {
  const declined = request.closed.status === 'declined';
  return (
    <Alert tone="info">
      <span className="grid gap-1">
        <b>
          {declined ? `${maker} can’t take this request` : 'This request was cancelled'}
          {request.closed.at && ` (${formatDate(request.closed.at)})`}
        </b>
        {request.closed.note && <span>“{request.closed.note}”</span>}
        <span>Nothing more will happen with it. You won’t be asked to pay.</span>
      </span>
    </Alert>
  );
}

function DesignSummary({ request }) {
  const { design, options } = request;
  const picked = [options.colour, options.size].filter(Boolean).join(' · ');
  return (
    <section
      aria-label="What you asked for"
      className="grid grid-cols-[72px_1fr] items-center gap-3.5 rounded-panel border border-line bg-surface p-4"
    >
      <div className="size-[72px] overflow-hidden rounded-md bg-sunk">
        {design?.cover && (
          <img
            src={imageUrl(design.cover.url, { width: 144, height: 144 })}
            alt=""
            width="72"
            height="72"
            className="size-full object-cover"
          />
        )}
      </div>
      <div className="grid gap-0.5 text-[14px]">
        {request.price != null && <b className="tabular-nums">{formatRupees(request.price)}</b>}
        {picked && <span>{picked}</span>}
        {options.notes && <span className="text-muted">“{options.notes}”</span>}
        {design && (
          <Link to={`/designs/${design.slug}`} className="text-[13px]">
            View the design
          </Link>
        )}
      </div>
    </section>
  );
}

function CustomSummary({ request, maker }) {
  const c = request.custom;
  const budget = budgetText(c.budgetMin, c.budgetMax, formatRupees);
  const facts = [
    c.size && `Size: ${c.size}`,
    c.colours && `Colours: ${c.colours}`,
    budget && `Budget: ${budget}`,
    c.neededBy && `Needed by ${formatDate(c.neededBy)}`,
  ].filter(Boolean);
  return (
    <section
      aria-labelledby="custom-summary"
      className="grid gap-2.5 rounded-panel border border-line bg-surface p-4"
    >
      <h2 id="custom-summary" className="text-[1.05rem]">
        What you asked for
      </h2>
      {c.description && <p className="text-[14px] whitespace-pre-line">{c.description}</p>}
      {c.references?.length > 0 && (
        <ul aria-label="Reference photos" className="flex flex-wrap gap-2">
          {c.references.map((ref) => (
            <li key={ref.url}>
              <a href={ref.url} target="_blank" rel="noopener noreferrer">
                <img
                  src={imageUrl(ref.url, { width: 160, height: 160 })}
                  alt={ref.alt || 'Reference photo'}
                  width="80"
                  height="80"
                  className="size-20 rounded-md object-cover"
                />
              </a>
            </li>
          ))}
        </ul>
      )}
      {c.referencesRemovedAt && (
        <p className="text-[13px] text-muted">The reference photos have been removed.</p>
      )}
      {c.link && (
        <a
          href={c.link}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="text-[14px] break-all"
        >
          {c.link}
        </a>
      )}
      {facts.length > 0 && <p className="text-[14px]">{facts.join(' · ')}</p>}
      {request.price != null ? (
        <p className="text-[14px]">
          <b>Agreed: {formatRupees(request.price)}</b>
          {c.agreedDate && `, ready by ${formatDate(c.agreedDate)}`}
        </p>
      ) : (
        <p className="text-[13px] text-muted">
          The agreed price appears here once {maker} accepts.
        </p>
      )}
    </section>
  );
}

function ShopPanel({ request, maker }) {
  const { shop, contact, paymentNote } = request;
  const closed = Boolean(request.closed);
  return (
    <section
      aria-labelledby="shop-panel"
      className="grid gap-2.5 rounded-panel border border-line bg-surface p-4"
    >
      <h2 id="shop-panel" className="text-[1.05rem]">
        {shop ? (
          <Link
            to={`/c/${encodeURIComponent(shop.handle)}`}
            className="text-ink no-underline hover:underline"
          >
            {shop.displayName}
          </Link>
        ) : (
          'The maker'
        )}
      </h2>
      <p className="text-[14px] text-muted">Chat and payment happen with {maker} directly.</p>
      {!closed &&
        (paymentNote ? (
          <div className="grid gap-1 rounded-card bg-sunk px-3 py-2.5 text-[14px]">
            <b>How to pay</b>
            <span className="whitespace-pre-line">{paymentNote}</span>
          </div>
        ) : request.status === 'sent' ? (
          <p className="text-[13px] text-muted">
            Payment details appear here once {maker} accepts.
          </p>
        ) : null)}
      {contact && (contact.whatsappUrl || contact.instagramUrl) && (
        <ContactButtons contact={contact} maker={maker} size="sm" />
      )}
    </section>
  );
}

/** /track/:code: the customer's request status. No login; the code in the link is the key. */
export default function TrackPage() {
  const { code } = useParams();
  const { state } = useLocation();
  const {
    data: request,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetTrackingQuery(code, {
    // The maker updates the status from their inbox; check now and then while open.
    pollingInterval: 60_000,
    skipPollingIfUnfocused: true,
    refetchOnMountOrArgChange: true,
  });
  // Set by the request form on the way here (kept by the browser across reloads).
  const justSent = Boolean(state?.sent);

  if (isLoading) {
    return (
      <LoadingShape label="Loading your request" className="mx-auto grid max-w-2xl gap-4">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full rounded-panel" />
        <Skeleton className="h-40 w-full rounded-panel" />
      </LoadingShape>
    );
  }
  if (isError && error?.status === 404) return <NotFoundPage />;
  if (isError || !request) {
    return <LoadError error={error} onRetry={refetch} fallback={'Couldn’t load your request.'} />;
  }

  const maker = request.shop ? firstName(request.shop.displayName) : 'The maker';
  const custom = request.type === 'custom';
  const title = custom ? 'Your custom piece' : (request.design?.title ?? 'Your request');
  const expected = request.expectedBy && !request.closed && request.status !== 'finished';

  return (
    <>
      <title>{`Request RQ-${request.number} · Loopbook`}</title>
      <meta name="robots" content="noindex" />
      {justSent && !request.closed && <SentBanner request={request} maker={maker} />}

      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">
            Request RQ-{request.number}
            {custom && ' · Custom'}
            {request.customerName && ` · for ${request.customerName}`}
          </p>
          <h1 className="text-[clamp(1.5rem,3.2vw,2.1rem)]">{title}</h1>
          <div className="flex flex-wrap items-center gap-2 text-[13.5px] text-muted">
            <StatusChip kind="request" value={request.status} />
            <span>Sent {formatDate(request.createdAt)}</span>
            {expected && <span>· Expected by {formatDate(request.expectedBy)}</span>}
          </div>
        </div>
        <TrackingLink url={request.trackingUrl} />
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="status"
          className="grid gap-3 rounded-panel border border-line bg-surface p-4 sm:p-5"
        >
          <h2 id="status" className="text-[1.05rem]">
            Status
          </h2>
          {request.closed ? (
            <Closed request={request} maker={maker} />
          ) : (
            <Steps request={request} maker={maker} />
          )}
          <p className="text-[13px] text-muted">
            Bookmark this page. It updates whenever {maker} changes the status. No login needed.
          </p>
        </section>
        <div className="grid gap-4">
          {custom && request.custom ? (
            <CustomSummary request={request} maker={maker} />
          ) : (
            <DesignSummary request={request} />
          )}
          <ShopPanel request={request} maker={maker} />
        </div>
      </div>
    </>
  );
}
