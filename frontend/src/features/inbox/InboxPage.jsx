import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Alert, Button, Spinner, useToast } from '@/components/ui/index.js';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { useGetMyShopQuery } from '@/features/shops/shopsApi.js';
import { cn } from '@/utils/cn.js';
import { NEXT_STEP, readTab, TABS } from './inboxText.js';
import { useChangeRequestStatusMutation, useListInboxQuery } from './inboxApi.js';
import { RequestCard } from './RequestCard.jsx';
import { AcceptCustomDialog, CloseDialog } from './StatusDialogs.jsx';

const tabClass = (on) =>
  cn(
    'rounded-full border px-3.5 py-1.5 text-[13.5px] font-medium whitespace-nowrap',
    on ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-muted hover:text-ink',
  );

const EMPTY = {
  new: 'No new requests. Share your shop link so customers can find you.',
  active: 'Nothing in progress right now.',
  done: 'Finished, declined and cancelled requests show up here.',
};

function ShopLink() {
  const toast = useToast();
  const { data: shop } = useGetMyShopQuery();
  if (!shop) return null;
  const url = `${window.location.origin}${shop.shopPath}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Shop link copied');
    } catch {
      toast('Couldn’t copy the link. Select it and copy it instead.', { tone: 'error' });
    }
  };
  return (
    <div className="flex max-w-full items-center gap-2 rounded-card border border-line bg-surface py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 truncate text-[13px]">{url.replace(/^https?:\/\//, '')}</code>
      <Button size="sm" onClick={copy}>
        Copy shop link
      </Button>
    </div>
  );
}

const DONE_TOAST = {
  accepted: 'Accepted. Share your payment details in the chat.',
  declined: 'Request declined',
  cancelled: 'Order cancelled',
};

/** /inbox: requests sent through the crocheter's shop link, by tab, with the next step for each. */
export default function InboxPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = readTab(params.get('tab'));
  const pageNo = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const { data, isLoading, isFetching, isError, error, refetch } = useListInboxQuery({
    tab,
    page: pageNo,
  });
  const [change] = useChangeRequestStatusMutation();
  const [busyId, setBusyId] = useState(null);
  const [dialog, setDialog] = useState(null); // { kind, request }

  const counts = data?.page?.counts ?? {};
  const items = data?.items ?? [];

  /** Sends the change; returns the error for dialogs to show, or null. */
  const send = async (request, body) => {
    setBusyId(request.id);
    try {
      await change({ id: request.id, body }).unwrap();
      toast(
        DONE_TOAST[body.status] ??
          `${Object.values(NEXT_STEP).find((s) => s.status === body.status)?.done ?? 'Updated'}. ${request.customer.name} sees it on their tracking page.`,
      );
      setDialog(null);
      return null;
    } catch (err) {
      if (err?.status === 409) {
        // Changed elsewhere: the list refreshes; say what happened.
        toast(err.message, { tone: 'error' });
        setDialog(null);
        return null;
      }
      if (!dialog)
        toast(err?.message ?? 'Couldn’t update the request. Try again.', { tone: 'error' });
      return err;
    } finally {
      setBusyId(null);
    }
  };

  const onAction = (request, action) => {
    if (action === 'accept-custom') setDialog({ kind: 'accept', request });
    else if (action === 'decline') setDialog({ kind: 'declined', request });
    else if (action === 'cancel') setDialog({ kind: 'cancelled', request });
    else send(request, { status: action === 'accept' ? 'accepted' : action });
  };

  const goTab = (value) => setParams(value === 'new' ? {} : { tab: value });

  return (
    <section className="grid gap-5">
      <title>Inbox · Loopbook</title>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-[1.6rem]">Inbox</h1>
          <p className="text-muted">Requests sent through your shop link.</p>
        </div>
        <ShopLink />
      </div>

      <div role="group" aria-label="Request status" className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={tab === t.value}
            onClick={() => goTab(t.value)}
            className={tabClass(tab === t.value)}
          >
            {t.label}
            {counts[t.value] != null && ` (${counts[t.value]})`}
          </button>
        ))}
      </div>

      {isError ? (
        <Alert>
          <span className="flex flex-wrap items-center justify-between gap-3">
            {error?.message ?? 'Couldn’t load your requests.'}
            <Button size="sm" onClick={refetch}>
              Try again
            </Button>
          </span>
        </Alert>
      ) : isLoading ? (
        <div className="grid min-h-[30vh] place-items-center text-muted">
          <Spinner className="size-6" label="Loading your requests" />
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-panel border border-dashed border-line px-4 py-12 text-center text-muted">
          {EMPTY[tab]}
        </p>
      ) : (
        <div className={cn('grid gap-3', isFetching && 'opacity-70')} aria-busy={isFetching}>
          {items.map((r) => (
            <RequestCard key={r.id} request={r} busy={busyId === r.id} onAction={onAction} />
          ))}
        </div>
      )}

      <Pagination
        filters={{ tab, page: pageNo }}
        pages={data?.page?.pages}
        toSearch={({ tab: t, page }) => {
          const p = new URLSearchParams();
          if (t !== 'new') p.set('tab', t);
          if (page > 1) p.set('page', String(page));
          const s = p.toString();
          return s ? `?${s}` : '';
        }}
      />

      {dialog?.kind === 'accept' && (
        <AcceptCustomDialog
          request={dialog.request}
          onClose={() => setDialog(null)}
          onSubmit={(body) => send(dialog.request, body)}
        />
      )}
      {(dialog?.kind === 'declined' || dialog?.kind === 'cancelled') && (
        <CloseDialog
          request={dialog.request}
          status={dialog.kind}
          onClose={() => setDialog(null)}
          onSubmit={(body) => send(dialog.request, body)}
        />
      )}
    </section>
  );
}
