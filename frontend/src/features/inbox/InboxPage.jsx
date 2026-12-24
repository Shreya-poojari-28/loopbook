import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAppSelector } from '@/app/hooks.js';
import { Parcel, ScallopEdge, SleepingCat, YarnAndHook } from '@/components/art/index.js';
import { CardRowsSkeleton, LoadError, useToast } from '@/components/ui/index.js';
import { selectUser } from '@/features/auth/authSlice.js';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { ShopLinkBox } from '@/features/shops/ShopLinkBox.jsx';
import { useGetMyShopQuery } from '@/features/shops/shopsApi.js';
import { cn } from '@/utils/cn.js';
import { NEXT_STEP, readTab, TABS } from './inboxText.js';
import { useChangeRequestStatusMutation, useListInboxQuery } from './inboxApi.js';
import { RequestCard } from './RequestCard.jsx';
import { AcceptCustomDialog, CloseDialog } from './StatusDialogs.jsx';

const TAB_TINT = { new: 'bg-blush', active: 'bg-butter', done: 'bg-accent-soft' };

const COUNT = 'font-display text-[1.5rem] leading-tight font-semibold tabular-nums';

/** A tab that is also the number for that tab, on a yarn label. */
function LabelTab({ value, label, count, on, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'flex min-w-0 flex-col items-start gap-x-2.5 rounded-l-2xl rounded-r-md border-[1.5px] py-2 pr-1 pl-2.5 text-left text-ink sm:min-w-36 sm:flex-row sm:items-center sm:pr-4 sm:pl-3',
        TAB_TINT[value],
        on ? 'border-ink shadow-[inset_0_-4px_0_var(--ink)]' : 'border-stitch hover:border-ink',
      )}
    >
      <span
        aria-hidden="true"
        className="hidden size-2.5 shrink-0 rounded-full border border-stitch bg-bg sm:block"
      />
      <span className="order-last text-[12.5px] font-medium whitespace-nowrap sm:text-[13.5px]">
        {label}
      </span>{' '}
      {count == null ? (
        <span aria-hidden="true" className={COUNT}>
          –
        </span>
      ) : (
        <span className={COUNT}>
          <span className="sr-only">(</span>
          {count}
          <span className="sr-only">)</span>
        </span>
      )}
    </button>
  );
}

const EMPTY = {
  new: {
    Drawing: SleepingCat,
    text: 'No new requests. Share your shop link so customers can find you.',
  },
  active: { Drawing: YarnAndHook, text: 'Nothing in progress right now.' },
  done: { Drawing: Parcel, text: 'Finished, declined and cancelled requests show up here.' },
};

function Empty({ tab }) {
  const { Drawing, text } = EMPTY[tab];
  return (
    <div className="stitched grid justify-items-center gap-4 rounded-panel border border-line bg-surface px-5 py-9 text-center">
      <Drawing className="h-32" />
      <p className="max-w-[42ch] text-muted">{text}</p>
    </div>
  );
}

function ShopLink() {
  const { data: shop } = useGetMyShopQuery();
  return shop ? <ShopLinkBox shopPath={shop.shopPath} /> : null;
}

const DONE_TOAST = {
  accepted: 'Accepted. Share your payment details in the chat.',
  declined: 'Request declined',
  cancelled: 'Order cancelled',
};

/** /inbox: requests sent through the crocheter's shop link, by tab, with the next step for each. */
export default function InboxPage() {
  const toast = useToast();
  const name = useAppSelector(selectUser)?.name;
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
    <section className="grid grid-cols-1 gap-5">
      <title>Inbox · Loopbook</title>
      <div>
        <header className="grid gap-5 rounded-t-panel bg-sky bg-stitches px-4 pt-5 pb-4 sm:px-7 sm:pt-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="grid gap-1">
              <h1 className="text-[clamp(1.6rem,3vw,2rem)]">Inbox</h1>
              <p className="text-muted">
                {name && `Hello, ${name}. `}Requests sent through your shop link.
              </p>
            </div>
            <ShopLink />
          </div>
          <div role="group" aria-label="Request status" className="grid grid-cols-3 gap-2 sm:flex">
            {TABS.map((t) => (
              <LabelTab
                key={t.value}
                {...t}
                count={counts[t.value]}
                on={tab === t.value}
                onClick={() => goTab(t.value)}
              />
            ))}
          </div>
        </header>
        <ScallopEdge className="text-sky" />
      </div>

      {isError ? (
        <LoadError error={error} onRetry={refetch} fallback={'Couldn’t load your requests.'} />
      ) : isLoading ? (
        <CardRowsSkeleton label="Loading your requests" />
      ) : items.length === 0 ? (
        <Empty tab={tab} />
      ) : (
        <div className={cn('grid gap-4', isFetching && 'opacity-70')} aria-busy={isFetching}>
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
