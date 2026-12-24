// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fill } from '@/test/fill.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';

const CATEGORIES = [
  { id: 'c1', name: 'Amigurumi', slug: 'amigurumi', order: 1 },
  { id: 'c2', name: 'Bags', slug: 'bags', order: 2 },
];
const PHOTO = {
  url: 'https://res.cloudinary.com/x/image/upload/v1/loopbook/frog.png',
  publicId: 'loopbook/frog',
  alt: 'Red crochet frog',
};

const card = (over) => ({
  id: 'o1',
  slug: 'strawberry-frog',
  title: 'Strawberry Frog',
  cover: PHOTO,
  category: { name: 'Amigurumi', slug: 'amigurumi' },
  difficulty: 'easy',
  status: 'published',
  visibility: 'shop',
  review: 'none',
  reviewReason: null,
  patternPrivate: true,
  hidden: null,
  price: 699,
  deliveryDays: 5,
  inShop: true,
  ...over,
});

const STORED = {
  id: 'o1',
  title: 'Strawberry Frog',
  slug: 'strawberry-frog',
  description: '',
  category: 'c1',
  difficulty: 'easy',
  tags: [],
  images: [PHOTO],
  materials: [],
  video: null,
  pattern: { abbreviations: [], sections: [], notes: '' },
  terminology: 'US',
  status: 'published',
  visibility: 'shop',
  review: 'none',
  reviewReason: null,
  patternPrivate: true,
  hidden: null,
  price: 699,
  deliveryDays: 5,
  inShop: true,
};

let list;
let stored;
let shop;
let calls;
let respond;

beforeEach(() => {
  list = [
    card(),
    card({
      id: 'o2',
      title: 'Cloud Pouch',
      visibility: 'library',
      review: 'pending',
      patternPrivate: false,
    }),
    card({ id: 'o3', title: 'Sun Hat', review: 'rejected', reviewReason: 'Photo is blurry' }),
    card({ id: 'o4', title: 'Mini Whale', status: 'draft', inShop: false }),
  ];
  stored = structuredClone(STORED);
  shop = { handle: 'meera-loops', shopPath: '/c/meera-loops', offerings: [] };
  calls = [];
  respond = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const { pathname } = new URL(req.url);
      const path = pathname.replace('/api/v1', '');
      const body = req.method === 'GET' ? null : JSON.parse((await req.clone().text()) || 'null');
      if (req.method !== 'GET') calls.push({ method: req.method, path, body });
      if (respond && req.method !== 'GET') {
        const r = respond(req, path, body);
        if (r) return r;
      }
      if (path === '/categories') return jsonResponse(200, { success: true, data: CATEGORIES });
      if (path === '/shops/me') return jsonResponse(200, { success: true, data: shop });
      if (path === '/designs/mine' && req.method === 'GET') {
        return jsonResponse(200, { success: true, data: list });
      }
      if (path === '/designs/mine' && req.method === 'POST') {
        stored = { ...STORED, ...body, id: 'o9', slug: 'honey-frog', images: [] };
        return jsonResponse(201, { success: true, data: stored });
      }
      const share = path.match(/^\/designs\/mine\/(\w+)\/share$/);
      if (share) {
        stored = { ...stored, visibility: 'library', review: 'pending' };
        list = list.map((d) =>
          d.id === share[1] ? { ...d, visibility: 'library', review: 'pending' } : d,
        );
        return jsonResponse(200, { success: true, data: stored });
      }
      if (path === `/designs/mine/${stored.id}` && req.method === 'GET') {
        return jsonResponse(200, { success: true, data: stored });
      }
      if (path === `/designs/mine/${stored.id}` && req.method === 'PATCH') {
        stored = { ...stored, ...body };
        return jsonResponse(200, { success: true, data: stored });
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
const row = async (name) => within(await screen.findByRole('article', { name }));

describe('My designs', () => {
  it('lists own designs with where each one shows', async () => {
    renderApp('/shop/designs', crocheter);
    const frog = await row('Strawberry Frog');
    expect(frog.getByText('Only my shop')).toBeInTheDocument();
    expect(frog.getByText('🔒 Pattern private')).toBeInTheDocument();
    expect(frog.getByText('Amigurumi · ₹699 · ready in 5 days')).toBeInTheDocument();
    expect(frog.getByRole('button', { name: 'Share with library' })).toBeInTheDocument();

    const pouch = await row('Cloud Pouch');
    expect(pouch.getByText('Library: waiting for review')).toBeInTheDocument();
    expect(pouch.getByText('Pattern shared')).toBeInTheDocument();
    expect(pouch.queryByRole('button', { name: 'Share with library' })).not.toBeInTheDocument();

    const hat = await row('Sun Hat');
    expect(hat.getByText('Library: not approved')).toBeInTheDocument();
    expect(hat.getByText('Admin: “Photo is blurry”')).toBeInTheDocument();

    const whale = await row('Mini Whale');
    expect(whale.getByText('Draft')).toBeInTheDocument();
    expect(whale.queryByRole('button', { name: 'Share with library' })).not.toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('starts a new design from the first place on the shelf', async () => {
    renderApp('/shop/designs', crocheter);
    const shelf = await screen.findByRole('list', { name: 'Your designs' });
    expect(within(shelf).getAllByRole('listitem')).toHaveLength(5);
    expect(within(shelf).getAllByRole('link')[0]).toHaveAttribute('href', '/shop/designs/new');
    expect(screen.getByRole('link', { name: '+ New design' })).toBeInTheDocument();
  });

  it('says how to start when there are no designs yet', async () => {
    list = [];
    renderApp('/shop/designs', crocheter);
    expect(
      await screen.findByRole('heading', { name: 'No designs of your own yet.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ New design' })).toHaveAttribute(
      'href',
      '/shop/designs/new',
    );
    await expectNoA11yViolations();
  });

  it('shares a design with the library after a confirm', async () => {
    const user = userEvent.setup();
    renderApp('/shop/designs', crocheter);
    await user.click(
      (await row('Strawberry Frog')).getByRole('button', { name: 'Share with library' }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Share “Strawberry Frog” with the library?' }),
    );
    await user.click(dialog.getByRole('button', { name: 'Send for review' }));
    expect(await screen.findByText('Sent to the admin for review')).toBeInTheDocument();
    expect(calls).toEqual([{ method: 'POST', path: '/designs/mine/o1/share', body: null }]);
    expect(
      await (await row('Strawberry Frog')).findByText('Library: waiting for review'),
    ).toBeInTheDocument();
  });
});

describe('original design editor', () => {
  it('asks to set up the shop first', async () => {
    shop = null;
    renderApp('/shop/designs/new', crocheter);
    expect(
      await screen.findByText('Set up your shop first: your designs are sold there.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Set up my shop' })).toHaveAttribute(
      'href',
      '/shop/settings',
    );
  });

  it('creates a draft with price, days and an open pattern', { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/shop/designs/new', crocheter);
    await fill(user, await screen.findByLabelText(/^Title/), 'Honey Frog');
    await waitFor(() => expect(screen.getByRole('option', { name: 'Bags' })).toBeInTheDocument());
    await expectNoA11yViolations();
    await user.selectOptions(screen.getByLabelText(/^Category/), 'Bags');
    await user.click(screen.getByRole('radio', { name: 'Easy' }));
    // The strand of yarn follows along, and jumps to a part.
    const parts = within(screen.getByRole('navigation', { name: 'Parts of the design' }));
    expect(parts.getByRole('button', { name: 'Basics Filled in' })).toBeInTheDocument();
    await user.click(parts.getByRole('button', { name: 'Price Not yet' }));
    expect(screen.getByRole('heading', { name: 'Price and your shop' })).toHaveFocus();
    expect(screen.queryByLabelText(/Link name/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^Credit/)).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Only my shop/ })).toBeChecked();
    const privacy = screen.getByRole('checkbox', { name: /Keep my video and pattern private/ });
    expect(privacy).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Enter your price')).toBeInTheDocument();
    expect(screen.getByText('Enter the days you need')).toBeInTheDocument();

    await fill(user, screen.getByLabelText(/Your price/), '650');
    await fill(user, screen.getByLabelText(/Days to make/), '4');
    await user.click(privacy);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/shop/designs/o9/edit'));
    const post = calls.find((c) => c.method === 'POST');
    expect(post.path).toBe('/designs/mine');
    expect(post.body).toMatchObject({
      title: 'Honey Frog',
      category: 'c2',
      price: 650,
      deliveryDays: 4,
      patternPrivate: false,
      status: 'draft',
    });
    expect(post.body).not.toHaveProperty('slug');
    expect(post.body).not.toHaveProperty('credit');
    expect(post.body).not.toHaveProperty('share');
  });

  it('shares an edited design with the library when saving', { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    renderApp('/shop/designs/o1/edit', crocheter);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Strawberry Frog' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /Share with the library/ }));
    const privacy = screen.getByRole('checkbox', { name: /Keep my video and pattern private/ });
    expect(privacy).toBeDisabled();
    expect(privacy).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByText('Changes saved. Sent to the admin for review.'),
    ).toBeInTheDocument();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'PATCH /designs/mine/o1',
      'POST /designs/mine/o1/share',
    ]);
    expect(calls[0].body).not.toHaveProperty('patternPrivate');
    expect(
      await screen.findByText(/Waiting for the admin’s review to join the library/),
    ).toBeInTheDocument();
  });

  it('shows the API’s field errors', { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    respond = (req, path) =>
      path === '/designs/mine/o1'
        ? jsonResponse(400, {
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Check the fields',
              fields: { price: 'Price is too high' },
            },
          })
        : null;
    renderApp('/shop/designs/o1/edit', crocheter);
    await user.click(await screen.findByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Price is too high')).toBeInTheDocument();
    expect(screen.getByText('Couldn’t save. Check the fields marked in red.')).toBeInTheDocument();
  });

  it('shows a hidden design without the form', async () => {
    stored = { ...stored, status: 'hidden', hidden: { reason: 'Copied from a book' } };
    renderApp('/shop/designs/o1/edit', crocheter);
    expect(
      await screen.findByText(/An admin has hidden this design: “Copied from a book”/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });

  it('explains when a design can’t be deleted', async () => {
    const user = userEvent.setup();
    respond = (req) =>
      req.method === 'DELETE'
        ? jsonResponse(409, {
            success: false,
            error: {
              code: 'DESIGN_IN_USE',
              message:
                '2 orders use this design. Save it as a draft instead to take it out of your shop.',
            },
          })
        : null;
    renderApp('/shop/designs/o1/edit', crocheter);
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Delete “Strawberry Frog”?' }));
    await user.click(dialog.getByRole('button', { name: 'Delete design' }));
    expect(await dialog.findByText(/2 orders use this design/)).toBeInTheDocument();
  });
});
