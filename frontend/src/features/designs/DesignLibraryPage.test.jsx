// @vitest-environment jsdom
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';

const CATEGORIES = [
  { id: 'c1', name: 'Amigurumi', slug: 'amigurumi' },
  { id: 'c2', name: 'Bags', slug: 'bags' },
];
const design = (n, extra = {}) => ({
  id: `d${n}`,
  slug: `design-${n}`,
  title: `Design ${n}`,
  cover: { url: `https://res.cloudinary.com/x/image/upload/v1/loopbook/d${n}.png`, alt: 'x' },
  category: CATEGORIES[0],
  difficulty: 'easy',
  estimatedHours: 2,
  tags: [],
  original: null,
  ...extra,
});

let designRequests;
let designsResponse;

beforeEach(() => {
  designRequests = [];
  designsResponse = () =>
    jsonResponse(200, {
      success: true,
      data: [design(1), design(2, { original: { id: 'u', name: 'Priya' } })],
      meta: { page: 1, limit: 12, total: 2, pages: 1, sort: 'newest' },
    });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const url = new URL(req.url);
      if (url.pathname.endsWith('/categories')) {
        return jsonResponse(200, { success: true, data: CATEGORIES });
      }
      if (url.pathname.endsWith('/designs')) {
        designRequests.push(Object.fromEntries(url.searchParams));
        return designsResponse(url);
      }
      return new Response(null, { status: 404 });
    }),
  );
});

const lastRequest = () => designRequests.at(-1);

describe('design library', () => {
  it('shows cards from the API', async () => {
    renderApp('/designs');

    expect(await screen.findByText('2 designs')).toBeInTheDocument();
    const first = screen.getByRole('link', { name: /Design 1/ });
    expect(first).toHaveAttribute('href', '/designs/design-1');
    expect(within(first).getByText('Easy')).toBeInTheDocument();
    // Two balls of yarn next to the word.
    expect(within(first).getByText('Easy').previousSibling.children).toHaveLength(2);
    expect(screen.getByText('Original by Priya')).toBeInTheDocument();
    expect(first.querySelector('img').getAttribute('src')).toContain('/upload/f_auto,q_auto,w_480');
    expect(lastRequest()).toEqual({ limit: '12' });
    await expectNoA11yViolations();
  });

  it('keeps search and filters in the address and sends them to the API', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/designs');
    await screen.findByText('2 designs');

    await user.type(screen.getByRole('searchbox', { name: 'Search designs' }), 'bee{Enter}');
    await user.click(await screen.findByRole('button', { name: 'Amigurumi' }));
    await user.click(screen.getByRole('button', { name: 'Advanced' }));
    await user.click(screen.getByRole('button', { name: 'Beginner' }));
    await user.selectOptions(screen.getByLabelText('Sort by'), 'title');

    await waitFor(() =>
      expect(router.state.location.search).toBe(
        '?q=bee&category=amigurumi&difficulty=beginner%2Cadvanced&sort=title',
      ),
    );
    await waitFor(() =>
      expect(lastRequest()).toEqual({
        q: 'bee',
        category: 'amigurumi',
        difficulty: 'beginner,advanced',
        sort: 'title',
        limit: '12',
      }),
    );
    expect(screen.getByRole('button', { name: 'Amigurumi' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.title).toBe('Amigurumi designs · Loopbook');
  });

  it('reads filters from a shared link', async () => {
    renderApp('/designs?category=bags&difficulty=easy');
    await screen.findByText('2 designs');
    expect(lastRequest()).toEqual({ category: 'bags', difficulty: 'easy', limit: '12' });
    expect(screen.getByRole('button', { name: 'Easy' })).toHaveAttribute('aria-pressed', 'true');
  });

  describe('scrolling', () => {
    let observers;
    /** Scrolls the placeholders into view. */
    const reachEnd = () =>
      act(async () => observers.forEach((o) => o.callback([{ isIntersecting: true }])));

    beforeEach(() => {
      observers = new Set();
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(callback) {
            this.callback = callback;
          }
          observe() {
            observers.add(this);
          }
          disconnect() {
            observers.delete(this);
          }
        },
      );
      // Page 2 repeats a design from page 1, as when one is added in between.
      const pages = { 1: [design(1), design(2)], 2: [design(2), design(3)], 3: [design(4)] };
      designsResponse = (url) =>
        jsonResponse(200, {
          success: true,
          data: pages[url.searchParams.get('page') ?? 1],
          meta: { page: 1, limit: 12, total: 4, pages: 3, sort: 'newest' },
        });
    });

    it('loads the next designs until there are no more', async () => {
      const { container } = renderApp('/designs?category=bags');
      await screen.findByText('4 designs');
      expect(container.querySelectorAll('.shimmer').length).toBeGreaterThan(0);
      expect(designRequests).toHaveLength(1);

      await reachEnd();
      expect(await screen.findByText('Design 3')).toBeInTheDocument();
      expect(lastRequest()).toEqual({ category: 'bags', page: '2', limit: '12' });
      expect(screen.getAllByText('Design 2')).toHaveLength(1);

      await reachEnd();
      expect(await screen.findByText('Design 4')).toBeInTheDocument();
      expect(screen.getByText('Design 1')).toBeInTheDocument();
      expect(container.querySelector('.shimmer')).toBeNull();
      expect(observers.size).toBe(0);
      expect(designRequests).toHaveLength(3);
      await expectNoA11yViolations();
    });

    it('starts again from the first designs when a filter changes', async () => {
      const user = userEvent.setup();
      const { router } = renderApp('/designs?category=bags');
      await screen.findByText('4 designs');
      await reachEnd();
      await screen.findByText('Design 3');

      await user.click(screen.getByRole('button', { name: 'Easy' }));
      await waitFor(() => expect(screen.queryByText('Design 3')).toBeNull());
      expect(router.state.location.search).toBe('?category=bags&difficulty=easy');
      expect(lastRequest()).toEqual({ category: 'bags', difficulty: 'easy', limit: '12' });
    });

    it('keeps the list and offers a retry when the next designs fail', async () => {
      const works = designsResponse;
      const user = userEvent.setup();
      renderApp('/designs');
      await screen.findByText('4 designs');

      designsResponse = () =>
        jsonResponse(500, {
          success: false,
          error: { code: 'INTERNAL', message: 'Something broke' },
        });
      await reachEnd();
      expect(await screen.findByText('Something broke')).toBeInTheDocument();
      expect(screen.getByText('Design 1')).toBeInTheDocument();
      expect(observers.size).toBe(0);

      designsResponse = works;
      await user.click(screen.getByRole('button', { name: 'Try again' }));
      expect(await screen.findByText('Design 3')).toBeInTheDocument();
      expect(screen.queryByText('Something broke')).toBeNull();
    });
  });

  it('offers to clear filters when nothing matches', async () => {
    designsResponse = (url) =>
      jsonResponse(200, {
        success: true,
        data: url.searchParams.get('q') ? [] : [design(1)],
        meta: { page: 1, limit: 12, total: url.searchParams.get('q') ? 0 : 1, pages: 1 },
      });
    const user = userEvent.setup();
    const { router } = renderApp('/designs?q=zzz');

    expect(await screen.findByText('No designs match these filters.')).toBeInTheDocument();
    expect(screen.getByText('0 designs for “zzz”')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(await screen.findByText('1 design')).toBeInTheDocument();
  });

  it('shows an error with a retry', async () => {
    let fail = true;
    designsResponse = () =>
      fail
        ? jsonResponse(500, {
            success: false,
            error: { code: 'INTERNAL', message: 'Something broke' },
          })
        : jsonResponse(200, {
            success: true,
            data: [design(1)],
            meta: { page: 1, limit: 12, total: 1, pages: 1 },
          });
    const user = userEvent.setup();
    renderApp('/designs');

    expect(await screen.findByText('Something broke')).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('1 design')).toBeInTheDocument();
  });
});
