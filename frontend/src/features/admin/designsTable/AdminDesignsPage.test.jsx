// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const row = (n, extra = {}) => ({
  id: `d${n}`,
  title: `Design ${n}`,
  slug: `design-${n}`,
  status: 'published',
  visibility: 'library',
  review: 'none',
  cover: { url: `https://res.cloudinary.com/x/image/upload/v1/loopbook/d${n}.png`, alt: 'x' },
  category: { name: 'Amigurumi', slug: 'amigurumi' },
  owner: null,
  hasVideo: true,
  hiddenReason: null,
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...extra,
});

let designs;
let calls;
let respond; // optional override for writes

const page = (items, extra = {}) =>
  jsonResponse(200, {
    success: true,
    data: items,
    meta: { page: 1, limit: 20, total: items.length, pages: 1, ...extra },
  });

beforeEach(() => {
  designs = [
    row(1, { title: 'Honey Bear' }),
    row(2, { title: 'Draft Bunny', status: 'draft', hasVideo: false }),
    row(3, {
      title: 'Meera Fox',
      owner: { id: 'u1', name: 'Meera' },
      review: 'pending',
    }),
  ];
  calls = [];
  respond = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const url = new URL(req.url);
      const body = req.method === 'GET' ? null : JSON.parse((await req.clone().text()) || 'null');
      calls.push({ method: req.method, path: url.pathname, query: url.search, body });
      if (respond && req.method !== 'GET') return respond(req, body);
      if (url.pathname === '/api/v1/admin/designs') return page(designs);
      const hide = url.pathname.match(/^\/api\/v1\/admin\/designs\/(\w+)\/hide$/);
      if (hide) {
        const d = designs.find((x) => x.id === hide[1]);
        Object.assign(d, {
          status: body.hidden ? 'hidden' : 'published',
          hiddenReason: body.reason ?? null,
        });
        return jsonResponse(200, { success: true, data: d });
      }
      const del = url.pathname.match(/^\/api\/v1\/designs\/(\w+)$/);
      if (del && req.method === 'DELETE') {
        designs = designs.filter((x) => x.id !== del[1]);
        return jsonResponse(200, { success: true, data: null });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'No' } });
    }),
  );
});

const admin = {
  auth: { status: 'signedIn', user: { id: 'a1', name: 'Admin', role: 'admin' }, accessToken: 't' },
};
const listCalls = () => calls.filter((c) => c.path === '/api/v1/admin/designs');
const rowFor = async (title) =>
  (await screen.findByRole('cell', { name: new RegExp(`^${title}`) })).closest('tr');

describe('admin designs table', () => {
  it('lists every design with who made it, status and the right actions', async () => {
    renderApp('/admin/designs', admin);
    expect(await screen.findByRole('heading', { level: 1, name: 'Designs' })).toBeInTheDocument();
    expect(await screen.findByText('3 designs')).toBeInTheDocument();

    const bear = await rowFor('Honey Bear');
    expect(within(bear).getByText('Library')).toBeInTheDocument();
    expect(within(bear).getByText('Published')).toBeInTheDocument();
    expect(within(bear).getByRole('link', { name: 'Edit Honey Bear' })).toHaveAttribute(
      'href',
      '/admin/designs/d1/edit',
    );
    expect(within(bear).getByRole('button', { name: 'Delete Honey Bear' })).toBeInTheDocument();

    // Originals can't be edited or deleted by admins: only reviewed or hidden.
    const fox = await rowFor('Meera Fox');
    expect(within(fox).getByText('Meera (original)')).toBeInTheDocument();
    expect(within(fox).getByText('In review')).toBeInTheDocument();
    expect(within(fox).queryByRole('link', { name: /Edit/ })).not.toBeInTheDocument();
    expect(within(fox).queryByRole('button', { name: /Delete/ })).not.toBeInTheDocument();
    expect(within(fox).getByRole('link', { name: 'Review' })).toHaveAttribute(
      'href',
      '/admin/reviews',
    );
    expect(within(fox).getByRole('button', { name: 'Hide Meera Fox' })).toBeInTheDocument();
  });

  it('keeps search, status and source in the URL and sends them to the API', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/admin/designs?status=draft&page=2', admin);
    await screen.findByText('3 designs');
    expect(listCalls()[0].query).toBe('?status=draft&page=2&limit=20');
    expect(screen.getByRole('button', { name: 'Drafts' })).toHaveAttribute('aria-pressed', 'true');

    await user.type(screen.getByRole('searchbox', { name: /Search designs/ }), 'bear{Enter}');
    await waitFor(() => expect(router.state.location.search).toBe('?q=bear&status=draft'));

    await user.click(screen.getByRole('button', { name: 'Hidden' }));
    await waitFor(() => expect(router.state.location.search).toBe('?q=bear&status=hidden'));

    await user.selectOptions(screen.getByLabelText('Made by'), 'original');
    await waitFor(() =>
      expect(router.state.location.search).toBe('?q=bear&status=hidden&source=original'),
    );
    await waitFor(() =>
      expect(listCalls().at(-1).query).toBe('?q=bear&status=hidden&source=original&limit=20'),
    );
  });

  it('shows page links when there is more than one page', async () => {
    designs = [row(1)];
    fetch.mockImplementationOnce(async () => page(designs, { total: 41, pages: 3 }));
    renderApp('/admin/designs?status=published', admin);
    const nav = await screen.findByRole('navigation', { name: 'Pages' });
    expect(within(nav).getByRole('link', { name: 'Page 2' })).toHaveAttribute(
      'href',
      '/admin/designs?status=published&page=2',
    );
  });

  it('hides a design only with a reason, then can unhide it', async () => {
    const user = userEvent.setup();
    renderApp('/admin/designs', admin);
    await user.click(
      within(await rowFor('Meera Fox')).getByRole('button', { name: 'Hide Meera Fox' }),
    );

    const dialog = await screen.findByRole('dialog', { name: 'Hide “Meera Fox”?' });
    expect(within(dialog).getByText('Meera will see this.')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Hide design' }));
    expect(await within(dialog).findByText(/at least 10 characters/)).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'PATCH')).toBe(false);

    await user.type(within(dialog).getByLabelText(/Reason/), 'Photos copied from another site');
    await user.click(within(dialog).getByRole('button', { name: 'Hide design' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(calls.find((c) => c.method === 'PATCH')).toMatchObject({
      path: '/api/v1/admin/designs/d3/hide',
      body: { hidden: true, reason: 'Photos copied from another site' },
    });
    expect(await screen.findByText('“Meera Fox” is hidden')).toBeInTheDocument();

    // The list refetches and the row now offers Unhide.
    const fox = await rowFor('Meera Fox');
    expect(await within(fox).findByText('Photos copied from another site')).toBeInTheDocument();
    await user.click(within(fox).getByRole('button', { name: 'Unhide Meera Fox' }));
    const again = await screen.findByRole('dialog', { name: 'Unhide “Meera Fox”?' });
    await user.click(within(again).getByRole('button', { name: 'Unhide' }));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === 'PATCH').at(-1).body).toEqual({ hidden: false }),
    );
  });

  it('deletes a library design after confirming', async () => {
    const user = userEvent.setup();
    renderApp('/admin/designs', admin);
    await user.click(
      within(await rowFor('Draft Bunny')).getByRole('button', { name: 'Delete Draft Bunny' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Delete “Draft Bunny”?' });
    expect(within(dialog).getByText(/can’t be undone/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(calls.find((c) => c.method === 'DELETE').path).toBe('/api/v1/designs/d2');
    expect(await screen.findByText('2 designs')).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: /Draft Bunny/ })).not.toBeInTheDocument();
  });

  it('explains when a design can’t be deleted because it is in use', async () => {
    const user = userEvent.setup();
    respond = () =>
      jsonResponse(409, {
        success: false,
        error: {
          code: 'DESIGN_IN_USE',
          message: '2 orders use this design. Hide it instead of deleting it.',
        },
      });
    renderApp('/admin/designs', admin);
    await user.click(
      within(await rowFor('Honey Bear')).getByRole('button', { name: 'Delete Honey Bear' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Delete “Honey Bear”?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      '2 orders use this design. Hide it instead of deleting it.',
    );
    expect(within(dialog).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('shows an empty state with a way to clear filters', async () => {
    const user = userEvent.setup();
    designs = [];
    const { router } = renderApp('/admin/designs?q=zebra', admin);
    expect(await screen.findByText('No designs match these filters.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
  });
});
