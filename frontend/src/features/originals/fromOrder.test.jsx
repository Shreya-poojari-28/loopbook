// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fill } from '@/test/fill.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const CATEGORIES = [{ id: 'c1', name: 'Amigurumi', slug: 'amigurumi', order: 1 }];

/** A finished custom order: accepted 1 Dec, agreed for 11 Dec (10 days), ₹1,200. */
const order = (over) => ({
  id: 'r1',
  number: 1042,
  trackingCode: 'RQ-1042-X7K2',
  type: 'custom',
  status: 'finished',
  allowedNext: [],
  createdAt: '2026-11-30T10:00:00.000Z',
  updatedAt: '2026-12-12T10:00:00.000Z',
  customer: {
    name: 'Asha',
    whatsapp: '919876543210',
    whatsappUrl: 'https://wa.me/919876543210',
    instagram: null,
    instagramUrl: null,
  },
  design: null,
  custom: {
    description: 'A small bear in my dog’s colours',
    references: [],
    agreedDate: '2026-12-11T00:00:00.000Z',
  },
  options: {},
  price: 1200,
  deliveryDays: null,
  expectedBy: null,
  completedRows: [],
  madeDesign: null,
  timeline: [
    { status: 'sent', at: '2026-11-30T10:00:00.000Z', by: 'customer', note: null },
    { status: 'accepted', at: '2026-12-01T00:00:00.000Z', by: 'crocheter', note: null },
    { status: 'finished', at: '2026-12-12T10:00:00.000Z', by: 'crocheter', note: null },
  ],
  ...over,
});

let request;
let calls;
let patchFails;

beforeEach(() => {
  request = order();
  calls = [];
  patchFails = false;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const { pathname } = new URL(req.url);
      const path = pathname.replace('/api/v1', '');
      const body = req.method === 'GET' ? null : JSON.parse((await req.clone().text()) || 'null');
      if (req.method !== 'GET') calls.push({ method: req.method, path, body });
      if (path === '/categories') return jsonResponse(200, { success: true, data: CATEGORIES });
      if (path === '/shops/me') {
        return jsonResponse(200, {
          success: true,
          data: { handle: 'meera-loops', shopPath: '/c/meera-loops', offerings: [] },
        });
      }
      if (path === '/requests/inbox') {
        return jsonResponse(200, {
          success: true,
          data: [
            request,
            order({
              id: 'r2',
              number: 1043,
              madeDesign: { id: 'o5', title: 'Blue Bear', status: 'published' },
            }),
          ],
          meta: {
            page: 1,
            limit: 20,
            total: 2,
            pages: 1,
            counts: { new: 0, active: 0, done: 2, all: 2 },
          },
        });
      }
      if (path === '/requests/r1' && req.method === 'GET') {
        return jsonResponse(200, { success: true, data: request });
      }
      if (path === '/requests/r1/to-design') {
        return jsonResponse(201, {
          success: true,
          data: { id: 'o9', ...body, status: 'draft', fromRequest: 'r1' },
        });
      }
      if (path === '/designs/mine/o9' && req.method === 'PATCH') {
        if (patchFails) {
          return jsonResponse(500, {
            success: false,
            error: { code: 'INTERNAL', message: 'Something went wrong' },
          });
        }
        return jsonResponse(200, { success: true, data: { id: 'o9', ...body } });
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

async function fillBasics(user) {
  await fill(user, await screen.findByLabelText(/^Title/), 'Brown Bear');
  await waitFor(() =>
    expect(screen.getByRole('option', { name: 'Amigurumi' })).toBeInTheDocument(),
  );
  await user.selectOptions(screen.getByLabelText(/^Category/), 'Amigurumi');
  await user.selectOptions(screen.getByLabelText(/^Difficulty/), 'Easy');
}

describe('Turn into a design', () => {
  it('shows on delivered custom orders in the inbox', async () => {
    renderApp('/inbox?status=done', crocheter);
    const [fresh, made] = await screen.findAllByRole('article');
    expect(within(fresh).getByRole('link', { name: 'Turn into a design' })).toHaveAttribute(
      'href',
      '/shop/designs/new?from=r1',
    );
    expect(within(made).getByRole('link', { name: 'Open its design' })).toHaveAttribute(
      'href',
      '/shop/designs/o5/edit',
    );
    expect(within(made).queryByRole('link', { name: 'Turn into a design' })).toBeNull();
  });

  it(
    'prefills the price and days, then saves the draft from the order',
    { timeout: 15_000 },
    async () => {
      const user = userEvent.setup();
      const { router } = renderApp('/shop/designs/new?from=r1', crocheter);
      expect(
        await screen.findByText(
          /From custom order RQ-1042 for Asha\. We filled in the price you agreed \(₹1,200\) and the days it took \(10 days\)\./,
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: 'Turn an order into a design' }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/Your price/)).toHaveValue('1200');
      expect(screen.getByLabelText(/Days to make/)).toHaveValue('10');
      // The customer's words aren't copied.
      expect(screen.getByLabelText(/^Description/)).toHaveValue('');

      await fillBasics(user);
      await user.click(screen.getByRole('button', { name: 'Save draft' }));

      await waitFor(() => expect(router.state.location.pathname).toBe('/shop/designs/o9/edit'));
      const [post, patch] = calls;
      expect(post.path).toBe('/requests/r1/to-design');
      expect(post.body).toMatchObject({
        title: 'Brown Bear',
        category: 'c1',
        difficulty: 'easy',
        price: 1200,
        deliveryDays: 10,
      });
      expect(post.body).not.toHaveProperty('status');
      expect(patch.path).toBe('/designs/mine/o9');
      expect(patch.body).toMatchObject({
        title: 'Brown Bear',
        status: 'draft',
        patternPrivate: true,
      });
      expect(calls).toHaveLength(2);
    },
  );

  it('opens the draft when only the first step saved', { timeout: 15_000 }, async () => {
    patchFails = true;
    const user = userEvent.setup();
    const { router } = renderApp('/shop/designs/new?from=r1', crocheter);
    await fillBasics(user);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(
      await screen.findByText(
        'Saved as a draft, but the rest didn’t save: Something went wrong. Check it and save again.',
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe('/shop/designs/o9/edit'));
  });

  it('points to the design when the order already is one', async () => {
    request = order({ madeDesign: { id: 'o5', title: 'Blue Bear', status: 'draft' } });
    renderApp('/shop/designs/new?from=r1', crocheter);
    expect(
      await screen.findByText('This order is already a design: “Blue Bear”.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open it' })).toHaveAttribute(
      'href',
      '/shop/designs/o5/edit',
    );
    expect(screen.queryByLabelText(/^Title/)).toBeNull();
  });

  it('explains when the order isn’t delivered or isn’t found', async () => {
    request = order({ status: 'shipped' });
    const { unmount } = renderApp('/shop/designs/new?from=r1', crocheter);
    expect(
      await screen.findByText('Only delivered custom orders can be turned into a design.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start a blank design' })).toHaveAttribute(
      'href',
      '/shop/designs/new',
    );
    unmount();

    renderApp('/shop/designs/new?from=nope', crocheter);
    expect(
      await screen.findByText('There’s no order of yours with this link.'),
    ).toBeInTheDocument();
  });
});
