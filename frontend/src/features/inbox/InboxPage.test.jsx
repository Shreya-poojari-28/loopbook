// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { todayIso } from '@/features/requests/customForm.js';
import { expectNoA11yViolations } from '@/test/axe.js';

const NEXT = {
  sent: ['accepted', 'declined'],
  accepted: ['paid', 'cancelled'],
  paid: ['in_progress', 'cancelled'],
  in_progress: ['shipped', 'cancelled'],
  shipped: ['finished'],
  finished: [],
  declined: [],
  cancelled: [],
};
const GROUP = {
  sent: 'new',
  accepted: 'active',
  paid: 'active',
  in_progress: 'active',
  shipped: 'active',
  finished: 'done',
  declined: 'done',
  cancelled: 'done',
};

const item = (over) => ({
  id: 'r1',
  number: 1042,
  trackingCode: 'RQ-1042-x7k2m9qa',
  type: 'design',
  status: 'sent',
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
  customer: {
    name: 'Ananya',
    whatsapp: '919800011111',
    whatsappUrl: 'https://wa.me/919800011111?text=Hi',
    instagram: null,
    instagramUrl: null,
  },
  design: { id: 'd1', title: 'Little Bee', slug: 'little-bee', cover: null },
  custom: null,
  options: { colour: 'yellow', notes: 'A birthday gift' },
  price: 449,
  deliveryDays: 6,
  expectedBy: null,
  completedRows: [],
  timeline: [{ status: 'sent', at: '2026-12-20T10:00:00.000Z', by: 'customer', note: null }],
  ...over,
});

let requests;
let patches;
let conflict;
let oddAnswer;

const withNext = (r) => ({ ...r, allowedNext: NEXT[r.status] });

beforeEach(() => {
  requests = [
    item(),
    item({
      id: 'r2',
      number: 1043,
      trackingCode: 'RQ-1043-abcdefgh',
      type: 'custom',
      design: null,
      options: {},
      price: null,
      customer: {
        name: 'Ravi',
        whatsapp: null,
        whatsappUrl: null,
        instagram: 'ravi.makes',
        instagramUrl: 'https://instagram.com/ravi.makes',
      },
      custom: {
        description: 'A bear like the photo',
        references: [],
        size: 'About 15 cm',
        budgetMin: 700,
        budgetMax: 1200,
      },
    }),
    item({ id: 'r3', number: 1040, status: 'accepted', expectedBy: '2026-12-27T10:00:00.000Z' }),
  ];
  patches = [];
  conflict = false;
  oddAnswer = false;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input) => {
      const url = new URL(input.url);
      if (url.pathname.endsWith('/shops/me')) {
        return jsonResponse(200, {
          success: true,
          data: { handle: 'meera-loops', shopPath: '/c/meera-loops' },
        });
      }
      if (url.pathname.endsWith('/requests/inbox') && oddAnswer) {
        return jsonResponse(200, { success: true, data: { accessToken: 't' } });
      }
      if (url.pathname.endsWith('/requests/inbox')) {
        const tab = url.searchParams.get('status');
        const counts = { new: 0, active: 0, done: 0 };
        for (const r of requests) counts[GROUP[r.status]] += 1;
        const items = requests.filter((r) => GROUP[r.status] === tab).map(withNext);
        return jsonResponse(200, {
          success: true,
          data: items,
          meta: { page: 1, limit: 20, total: items.length, pages: 1, counts },
        });
      }
      const m = url.pathname.match(/\/requests\/(\w+)\/status$/);
      if (m && input.method === 'PATCH') {
        const body = await input.json();
        patches.push({ id: m[1], ...body });
        if (conflict) {
          return jsonResponse(409, {
            success: false,
            error: {
              code: 'CONFLICT',
              message: 'This request was just changed somewhere else. Refresh and try again',
            },
          });
        }
        const r = requests.find((x) => x.id === m[1]);
        r.status = body.status;
        if (body.price != null) r.price = body.price;
        r.timeline = [
          ...r.timeline,
          {
            status: body.status,
            at: new Date().toISOString(),
            by: 'crocheter',
            note: body.note ?? null,
          },
        ];
        return jsonResponse(200, { success: true, data: withNext(r) });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'Nope' } });
    }),
  );
});

const crocheter = {
  auth: {
    status: 'signedIn',
    user: { id: 'u1', name: 'Meera', role: 'crocheter' },
    accessToken: 't',
  },
};
const card = (name) => within(screen.getByRole('article', { name: new RegExp(name) }));
const findCard = async (name) =>
  within(await screen.findByRole('article', { name: new RegExp(name) }));
const tab = (name) =>
  within(screen.getByRole('group', { name: 'Request status' })).getByRole('button', { name });

describe('InboxPage', () => {
  it('lists new requests with counts per tab and the shop link', async () => {
    renderApp('/inbox', crocheter);
    expect(await screen.findByRole('article', { name: /Little Bee/ })).toBeInTheDocument();
    expect(tab('New (2)')).toHaveAttribute('aria-pressed', 'true');
    expect(tab('In progress (1)')).toHaveAttribute('aria-pressed', 'false');
    expect(tab('Done (0)')).toBeInTheDocument();
    expect(await screen.findByText(/\/c\/meera-loops$/)).toBeInTheDocument();

    const bee = card('Little Bee');
    expect(bee.getByText('Ananya')).toBeInTheDocument();
    expect(bee.getByText('yellow · ₹449')).toBeInTheDocument();
    expect(bee.getByText('“A birthday gift”')).toBeInTheDocument();
    expect(bee.getByText('RQ-1042 · 20 Dec')).toBeInTheDocument();
    expect(bee.getByRole('link', { name: 'Chat with Ananya on WhatsApp' })).toHaveAttribute(
      'href',
      'https://wa.me/919800011111?text=Hi',
    );

    const custom = card('Custom request');
    expect(custom.getByText('A bear like the photo')).toBeInTheDocument();
    expect(custom.getByText('About 15 cm · budget ₹700 – ₹1,200')).toBeInTheDocument();
    expect(custom.getByRole('button', { name: 'Accept with price' })).toBeInTheDocument();
    expect(custom.getByRole('link', { name: 'Chat with Ravi on Instagram' })).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('accepts a design request in one tap and moves it to In progress', async () => {
    const user = userEvent.setup();
    renderApp('/inbox', crocheter);
    await user.click((await findCard('Little Bee')).getByRole('button', { name: 'Accept' }));
    expect(
      await screen.findByText('Accepted. Share your payment details in the chat.'),
    ).toBeInTheDocument();
    expect(patches).toEqual([{ id: 'r1', status: 'accepted' }]);
    await waitFor(() => expect(tab('New (1)')).toBeInTheDocument());
    expect(screen.queryByRole('article', { name: /Little Bee/ })).not.toBeInTheDocument();
    expect(tab('In progress (2)')).toBeInTheDocument();
  });

  it('accepts a custom request with the agreed price and date', async () => {
    const user = userEvent.setup();
    renderApp('/inbox', crocheter);
    await user.click(
      (await findCard('Custom request')).getByRole('button', { name: 'Accept with price' }),
    );
    const dialog = within(await screen.findByRole('dialog', { name: 'Accept RQ-1043 from Ravi' }));
    expect(dialog.getByText(/they asked for: budget ₹700 – ₹1,200/)).toBeInTheDocument();
    expect(dialog.getByLabelText(/Agreed price/)).toHaveFocus();
    await user.click(dialog.getByRole('button', { name: 'Accept request' }));
    expect(await dialog.findByText('Enter the price you agreed in the chat')).toBeInTheDocument();
    expect(dialog.getByText('Enter the delivery date you agreed')).toBeInTheDocument();

    await user.type(dialog.getByLabelText(/Agreed price/), '950');
    await user.type(dialog.getByLabelText(/Ready by/), todayIso());
    await user.click(dialog.getByRole('button', { name: 'Accept request' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(patches).toEqual([{ id: 'r2', status: 'accepted', price: 950, agreedDate: todayIso() }]);
  });

  it('declines with a note for the customer', async () => {
    const user = userEvent.setup();
    renderApp('/inbox', crocheter);
    await user.click((await findCard('Little Bee')).getByRole('button', { name: 'Decline' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Decline RQ-1042 from Ananya?' }),
    );
    await user.type(dialog.getByLabelText(/Note for the customer/), 'Fully booked this month');
    await user.click(dialog.getByRole('button', { name: 'Decline request' }));
    expect(await screen.findByText('Request declined')).toBeInTheDocument();
    expect(patches).toEqual([{ id: 'r1', status: 'declined', note: 'Fully booked this month' }]);

    await user.click(tab(/Done/));
    const done = within(await screen.findByRole('article', { name: /Little Bee/ }));
    expect(done.getByText('Your note: “Fully booked this month”')).toBeInTheDocument();
    expect(done.queryByRole('button')).not.toBeInTheDocument();
    expect(done.queryByRole('link', { name: /Chat/ })).not.toBeInTheDocument();
  });

  it('moves an accepted order along, links the make kit, and can cancel', async () => {
    const user = userEvent.setup();
    renderApp('/inbox?tab=active', crocheter);
    const order = await findCard('Little Bee');
    expect(order.getByText('RQ-1040 · 20 Dec · due 27 Dec')).toBeInTheDocument();
    expect(order.getByRole('link', { name: 'Make kit' })).toHaveAttribute(
      'href',
      '/designs/little-bee/kit?request=r3',
    );
    await user.click(order.getByRole('button', { name: 'Mark as paid' }));
    expect(
      await screen.findByText('Marked as paid. Ananya sees it on their tracking page.'),
    ).toBeInTheDocument();
    expect(
      (await findCard('Little Bee')).getByRole('button', { name: 'Start making' }),
    ).toBeInTheDocument();

    await user.click(card('Little Bee').getByRole('button', { name: 'Cancel order' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Cancel order RQ-1040?' }));
    await user.click(dialog.getByRole('button', { name: 'Cancel order' }));
    expect(await screen.findByText('Order cancelled')).toBeInTheDocument();
    expect(patches.map((p) => p.status)).toEqual(['paid', 'cancelled']);
  });

  it('shows how far orders in progress are, but not for new or finished ones', async () => {
    const user = userEvent.setup();
    renderApp('/inbox', crocheter);
    expect((await findCard('Little Bee')).queryByText(/^Step/)).not.toBeInTheDocument();
    await user.click(tab(/In progress/));
    expect(await screen.findByText('Step 2 of 6')).toBeInTheDocument();
  });

  it('shares the shop link where the device can', async () => {
    const share = vi.fn(async () => {});
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    const user = userEvent.setup();
    renderApp('/inbox', crocheter);
    await user.click(await screen.findByRole('button', { name: 'Share shop link' }));
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ url: `${window.location.origin}/c/meera-loops` }),
    );
    delete navigator.share;
  });

  it('says so when the request was changed somewhere else', async () => {
    const user = userEvent.setup();
    conflict = true;
    renderApp('/inbox', crocheter);
    await user.click((await findCard('Little Bee')).getByRole('button', { name: 'Accept' }));
    expect(
      await screen.findByText(
        'This request was just changed somewhere else. Refresh and try again',
      ),
    ).toBeInTheDocument();
  });

  it('shows an empty tab', async () => {
    renderApp('/inbox?tab=done', crocheter);
    expect(
      await screen.findByText('Finished, declined and cancelled requests show up here.'),
    ).toBeInTheDocument();
  });

  it('shows an empty tab when the answer is not a list', async () => {
    oddAnswer = true;
    renderApp('/inbox', crocheter);
    expect(
      await screen.findByText('No new requests. Share your shop link so customers can find you.'),
    ).toBeInTheDocument();
  });
});
