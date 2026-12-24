// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const design = (n) => ({
  id: `d${n}`,
  slug: `design-${n}`,
  title: `Design ${n}`,
  cover: null,
  category: { id: 'c1', name: 'Bags', slug: 'bags' },
  difficulty: 'easy',
  estimatedHours: 2,
  tags: [],
  original: null,
});

const as = (favourites = [], role = 'customer') => ({
  auth: {
    status: 'signedIn',
    user: { id: 'u1', name: 'Asha', role, favourites },
    accessToken: 'old',
  },
});

/** A small server: `saved` is the account's list, newest first. */
let saved;
let changes;
let answerChange;

const page = (all, url) => {
  const p = Number(url.searchParams.get('page') ?? 1);
  const limit = Number(url.searchParams.get('limit') ?? 12);
  return jsonResponse(200, {
    success: true,
    data: all.slice((p - 1) * limit, p * limit),
    meta: { page: p, limit, total: all.length, pages: Math.ceil(all.length / limit) },
  });
};

beforeEach(() => {
  saved = [];
  changes = [];
  answerChange = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const url = new URL(typeof req === 'string' ? req : req.url);
      const path = url.pathname.replace('/api/v1', '');
      if (path === '/auth/refresh') {
        return jsonResponse(200, {
          success: true,
          data: { user: as([]).auth.user, accessToken: 'new' },
        });
      }
      if (path === '/categories') return jsonResponse(200, { success: true, data: [] });
      if (path === '/designs') return page([design(1), design(2)], url);
      if (path === '/designs/design-1') {
        return jsonResponse(200, { success: true, data: { ...design(1), images: [], kit: null } });
      }
      if (path === '/users/me/favourites') return page(saved, url);
      const id = path.match(/^\/users\/me\/favourites\/(.+)$/)?.[1];
      if (id) {
        changes.push(`${req.method} ${id}`);
        const custom = await answerChange?.(req);
        if (custom) return custom;
        saved = saved.filter((d) => d.id !== id);
        if (req.method === 'POST') saved = [design(Number(id.slice(1))), ...saved];
        return jsonResponse(200, { success: true, data: { designId: id } });
      }
      return new Response(null, { status: 404 });
    }),
  );
});

const saveButton = (n) => screen.findByRole('button', { name: `Save Design ${n}` });
const savedButton = (n) =>
  screen.findByRole('button', { name: `Saved. Remove Design ${n} from saved designs` });
const serverError = () =>
  jsonResponse(500, { success: false, error: { code: 'INTERNAL', message: 'Something broke' } });

/** Holds the answer to a change until `release(response)`. */
function holdChange() {
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  answerChange = () => held;
  return (response) => release(response);
}

describe('favourite button', () => {
  it('shows what is saved, and saves and removes from a card', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/designs', as(['d2']));

    await savedButton(2);
    await user.click(await saveButton(1));
    await user.click(await savedButton(2));

    await savedButton(1);
    await saveButton(2);
    await waitFor(() => expect(changes).toEqual(['POST d1', 'DELETE d2']));
    expect(router.state.location.pathname).toBe('/designs'); // the card's link didn't open
    await expectNoA11yViolations();
  });

  it('fills at once, ignores a double click, and empties again if saving fails', async () => {
    const release = holdChange();
    const user = userEvent.setup();
    renderApp('/designs', as());

    await user.click(await saveButton(1));
    await user.click(await savedButton(1)); // still saving: nothing is sent
    expect(changes).toEqual(['POST d1']);

    release(serverError());
    expect(await screen.findByText('Something broke')).toBeInTheDocument();
    await saveButton(1);
  });

  it('works on the design page', async () => {
    const user = userEvent.setup();
    renderApp('/designs/design-1', as());
    await user.click(await saveButton(1));
    expect(await savedButton(1)).toHaveTextContent('Saved');
    await waitFor(() => expect(changes).toEqual(['POST d1']));
  });

  it('stays filled when the sign-in is refreshed on the way', async () => {
    answerChange = (req) =>
      req.headers.get('authorization') === 'Bearer old'
        ? jsonResponse(401, {
            success: false,
            error: { code: 'TOKEN_EXPIRED', message: 'Expired' },
          })
        : null;
    const user = userEvent.setup();
    const { store } = renderApp('/designs', as());
    await user.click(await saveButton(1));

    await waitFor(() => expect(store.getState().auth.accessToken).toBe('new'));
    await waitFor(() => expect(saved).toHaveLength(1));
    await waitFor(() => expect(store.getState().auth.user.favourites).toEqual(['d1']));
  });

  it('sends guests to sign in and back to the same page', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/designs?category=bags');
    await user.click(await saveButton(1));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toBe('?next=%2Fdesigns%3Fcategory%3Dbags');
    expect(changes).toEqual([]);
  });
});

describe('saved designs page', () => {
  it('lists saved designs, even ones saved on another device', async () => {
    saved = [design(2), design(1)];
    renderApp('/me/favourites', as([]));

    expect(await screen.findByText('2 designs')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Design 2',
      'Design 1',
    ]);
    await savedButton(1);
    expect(document.title).toBe('Saved designs · Loopbook');
    await expectNoA11yViolations();
  });

  it('links to the library when nothing is saved', async () => {
    renderApp('/me/favourites', as());
    expect(await screen.findByText('No saved designs yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse the design library' })).toHaveAttribute(
      'href',
      '/designs',
    );
  });

  it('takes a card out at once, and puts it back if removing fails', async () => {
    saved = [design(1), design(2)];
    const release = holdChange();
    const user = userEvent.setup();
    renderApp('/me/favourites', as(['d1', 'd2']));

    await user.click(await savedButton(1));
    await waitFor(() => expect(screen.queryByText('Design 1')).toBeNull());
    expect(screen.getByText('1 design')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();

    release(serverError());
    expect(await screen.findByText('Design 1')).toBeInTheDocument();
    expect(screen.getByText('Something broke')).toBeInTheDocument();
    expect(screen.getByText('2 designs')).toBeInTheDocument();
  });

  it('lets the yarn of a removed card run out, then closes the gap', async () => {
    saved = [design(1), design(2), design(3)];
    const user = userEvent.setup();
    const { container } = renderApp('/me/favourites', as(['d1', 'd2', 'd3']));

    await user.click(await savedButton(2));
    await waitFor(() => expect(screen.queryByText('Design 2')).toBeNull());
    // Only for the eyes: screen readers have the two cards left.
    expect(screen.getAllByRole('listitem').filter((li) => li.querySelector('h3'))).toHaveLength(2);
    const place = () => container.querySelector('li[aria-hidden="true"]');
    expect(place().previousSibling).toHaveTextContent('Design 1');
    expect(place().nextSibling).toHaveTextContent('Design 3');
    await waitFor(() => expect(place()).toBeNull(), { timeout: 2000 });
  });

  it('goes to the last page left when a page becomes empty', async () => {
    saved = Array.from({ length: 13 }, (_, i) => design(i + 1));
    const user = userEvent.setup();
    const { router } = renderApp('/me/favourites?page=2', as());

    await user.click(await savedButton(13));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(await screen.findByText('12 designs')).toBeInTheDocument();
    expect(await screen.findByText('Design 1')).toBeInTheDocument();
  });

  it('shows newly saved designs on the next visit', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/me/favourites', as());
    await user.click(await screen.findByRole('link', { name: 'Browse the design library' }));
    await user.click(await saveButton(2));
    await waitFor(() => expect(saved).toHaveLength(1));

    await router.navigate('/me/favourites');
    expect(await screen.findByText('1 design')).toBeInTheDocument();
    expect(screen.getByText('Design 2')).toBeInTheDocument();
  });

  it('asks guests to sign in', async () => {
    const { router } = renderApp('/me/favourites');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });
});
