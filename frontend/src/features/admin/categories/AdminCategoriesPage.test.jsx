// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

let categories;
let calls;
let respond;

beforeEach(() => {
  categories = [
    { id: 'c1', name: 'Amigurumi', slug: 'amigurumi', order: 1 },
    { id: 'c2', name: 'Bags', slug: 'bags', order: 2 },
  ];
  calls = [];
  respond = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const { pathname } = new URL(req.url);
      const body = req.method === 'GET' ? null : JSON.parse((await req.clone().text()) || 'null');
      calls.push({ method: req.method, path: pathname, body });
      if (respond && req.method !== 'GET') return respond(req, body);
      if (pathname === '/api/v1/categories' && req.method === 'GET') {
        return jsonResponse(200, { success: true, data: categories });
      }
      if (pathname === '/api/v1/categories' && req.method === 'POST') {
        const made = { id: 'c9', slug: body.slug ?? 'home-decor', order: 0, ...body };
        categories = [...categories, made];
        return jsonResponse(201, { success: true, data: made });
      }
      const id = pathname.match(/^\/api\/v1\/categories\/(\w+)$/)?.[1];
      if (id && req.method === 'PATCH') {
        categories = categories.map((c) => (c.id === id ? { ...c, ...body } : c));
        return jsonResponse(200, { success: true, data: categories.find((c) => c.id === id) });
      }
      if (id && req.method === 'DELETE') {
        categories = categories.filter((c) => c.id !== id);
        return jsonResponse(200, { success: true, data: null });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'No' } });
    }),
  );
});

const admin = {
  auth: { status: 'signedIn', user: { id: 'a1', name: 'Admin', role: 'admin' }, accessToken: 't' },
};
const writes = () => calls.filter((c) => c.method !== 'GET');
const addForm = () => screen.getByRole('form', { name: 'Add a category' });

describe('admin category manager', () => {
  it('lists categories in order', async () => {
    renderApp('/admin/categories', admin);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Categories' }),
    ).toBeInTheDocument();
    const rows = await screen.findAllByRole('row');
    expect(rows.slice(1).map((r) => within(r).getAllByRole('cell')[0].textContent)).toEqual([
      'Amigurumi',
      'Bags',
    ]);
  });

  it('adds a category, leaving slug and order to the API when blank', async () => {
    const user = userEvent.setup();
    renderApp('/admin/categories', admin);
    await screen.findByText('Amigurumi');

    await user.click(within(addForm()).getByRole('button', { name: 'Add category' }));
    expect(await within(addForm()).findByText('Name is required')).toBeInTheDocument();
    await user.type(within(addForm()).getByLabelText(/Slug/), 'Home Decor');
    await user.click(within(addForm()).getByRole('button', { name: 'Add category' }));
    expect(await within(addForm()).findByText(/single hyphens/)).toBeInTheDocument();
    expect(writes()).toHaveLength(0);

    await user.clear(within(addForm()).getByLabelText(/Slug/));
    await user.type(within(addForm()).getByLabelText(/Name/), 'Home decor');
    await user.click(within(addForm()).getByRole('button', { name: 'Add category' }));

    expect(await screen.findByText('Added “Home decor”')).toBeInTheDocument();
    expect(writes()[0]).toMatchObject({ method: 'POST', body: { name: 'Home decor' } });
    expect(await screen.findByRole('cell', { name: 'home-decor' })).toBeInTheDocument();
    expect(within(addForm()).getByLabelText(/Name/)).toHaveValue('');
  });

  it('shows a duplicate name from the API on the name field', async () => {
    const user = userEvent.setup();
    respond = () =>
      jsonResponse(409, {
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'A category with this name already exists',
          fields: { name: 'is already taken' },
        },
      });
    renderApp('/admin/categories', admin);
    await screen.findByText('Bags');
    await user.type(within(addForm()).getByLabelText(/Name/), 'bags');
    await user.click(within(addForm()).getByRole('button', { name: 'Add category' }));
    expect(await within(addForm()).findByText('Is already taken')).toBeInTheDocument();
  });

  it('edits a category, sending only what changed', async () => {
    const user = userEvent.setup();
    renderApp('/admin/categories', admin);
    await user.click(await screen.findByRole('button', { name: 'Edit Bags' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit “Bags”' });
    const name = within(dialog).getByLabelText(/Name/);
    await user.clear(name);
    await user.type(name, 'Bags and pouches');
    await user.clear(within(dialog).getByLabelText(/Order/));
    await user.type(within(dialog).getByLabelText(/Order/), '5');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(writes()[0]).toEqual({
      method: 'PATCH',
      path: '/api/v1/categories/c2',
      body: { name: 'Bags and pouches', order: 5 },
    });
    expect(await screen.findByRole('cell', { name: 'Bags and pouches' })).toBeInTheDocument();
  });

  it('deletes an unused category and explains when one is in use', async () => {
    const user = userEvent.setup();
    renderApp('/admin/categories', admin);
    await user.click(await screen.findByRole('button', { name: 'Delete Bags' }));
    let dialog = await screen.findByRole('dialog', { name: 'Delete “Bags”?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(screen.queryByRole('cell', { name: 'Bags' })).not.toBeInTheDocument(),
    );
    expect(writes()[0]).toMatchObject({ method: 'DELETE', path: '/api/v1/categories/c2' });

    respond = () =>
      jsonResponse(409, {
        success: false,
        error: {
          code: 'CATEGORY_IN_USE',
          message: '3 designs use this category. Move them to another category first.',
        },
      });
    await user.click(screen.getByRole('button', { name: 'Delete Amigurumi' }));
    dialog = await screen.findByRole('dialog', { name: 'Delete “Amigurumi”?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      '3 designs use this category',
    );
    expect(within(dialog).getByRole('button', { name: 'OK' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Amigurumi' })).toBeInTheDocument();
  });
});
