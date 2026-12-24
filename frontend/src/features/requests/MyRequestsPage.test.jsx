// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe.js';
import { fill } from '@/test/fill.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const year = new Date().getFullYear();
const SHOP = { handle: 'meera-loops', displayName: 'Meera’s Loops' };
const BEE = {
  id: 'r1',
  number: 1042,
  trackingCode: 'RQ-1042-x7k2',
  trackingPath: '/track/RQ-1042-x7k2',
  type: 'design',
  status: 'in_progress',
  createdAt: `${year}-03-20T10:00:00.000Z`,
  design: {
    id: 'd1',
    title: 'Little Bee',
    slug: 'little-bee',
    cover: { url: 'https://res.cloudinary.com/demo/image/upload/v1/bee.jpg' },
  },
  description: null,
  price: 449,
  expectedBy: `${year}-03-28T10:00:00.000Z`,
  shop: SHOP,
};
const CUSTOM = {
  ...BEE,
  id: 'r2',
  number: 1043,
  trackingCode: 'RQ-1043-a1b2',
  trackingPath: '/track/RQ-1043-a1b2',
  type: 'custom',
  status: 'sent',
  design: null,
  description: 'A tan puppy with floppy ears',
  price: null,
  expectedBy: null,
};
const SHOP_PAGE = {
  ...SHOP,
  bio: null,
  city: 'Pune',
  instagram: null,
  hasWhatsapp: true,
  custom: { accepting: true, note: null, startingPrice: null },
  designs: [],
};

let requests;
let pages;
let status;
let calls;

beforeEach(() => {
  requests = [CUSTOM, BEE];
  pages = 1;
  status = 200;
  calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input, init) => {
      const url = new URL(input.url ?? input);
      const path = url.pathname.replace('/api/v1', '');
      const method = input.method ?? init?.method ?? 'GET';
      calls.push(`${method} ${path}${url.search}`);
      if (path === '/requests/mine') {
        if (status !== 200) {
          return jsonResponse(status, {
            success: false,
            error: { code: 'BAD', message: 'Something broke' },
          });
        }
        const page = Number(url.searchParams.get('page'));
        return jsonResponse(200, {
          success: true,
          data: page > pages ? [] : requests,
          meta: { page, limit: 20, total: requests.length, pages: requests.length ? pages : 0 },
        });
      }
      if (path === '/shops/meera-loops') {
        return jsonResponse(200, { success: true, data: SHOP_PAGE });
      }
      if (path === '/shops/meera-loops/custom-requests') {
        requests = [CUSTOM, BEE];
        return jsonResponse(201, { success: true, data: CUSTOM });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'No' } });
    }),
  );
});

const as = (role = 'customer') => ({
  auth: { status: 'signedIn', user: { id: 'u1', name: 'Asha', role }, accessToken: 't' },
});

describe('My requests', () => {
  it('lists requests in the order the API sends, each opening its tracking page', async () => {
    const { container } = renderApp('/me/requests', as());

    const [custom, bee] = await screen.findAllByRole('article');
    expect(screen.getByRole('heading', { level: 1, name: 'My requests' })).toBeInTheDocument();
    expect(screen.getByText('2 requests')).toBeInTheDocument();
    expect(document.title).toBe('My requests · Loopbook');

    expect(within(custom).getByRole('link', { name: 'Your custom piece' })).toHaveAttribute(
      'href',
      '/track/RQ-1043-a1b2',
    );
    expect(custom).toHaveTextContent('Sent');
    expect(custom).toHaveTextContent('A tan puppy with floppy ears');
    expect(custom).not.toHaveTextContent('₹');
    expect(custom.querySelector('img')).toBeNull();

    expect(within(bee).getByRole('link', { name: 'Little Bee' })).toHaveAttribute(
      'href',
      '/track/RQ-1042-x7k2',
    );
    expect(bee).toHaveTextContent('In progress');
    expect(bee).toHaveTextContent('From Meera’s Loops · ₹449');
    expect(bee).toHaveTextContent('RQ-1042 · Sent 20 Mar · Expected by 28 Mar');
    expect(bee.querySelector('img').src).toContain('bee.jpg');
    await expectNoA11yViolations(container);
  });

  it('says how far each request is, and marks finished ones', async () => {
    requests = [
      CUSTOM,
      BEE,
      { ...BEE, id: 'r3', status: 'finished' },
      { ...BEE, id: 'r4', status: 'declined' },
    ];
    renderApp('/me/requests', as());
    const [sent, making, finished, declined] = await screen.findAllByRole('article');
    expect(sent).toHaveTextContent('Step 1 of 6');
    expect(making).toHaveTextContent('Step 4 of 6');
    expect(finished).toHaveTextContent('Finished');
    expect(finished).toHaveTextContent('Made with love');
    expect(making).not.toHaveTextContent('Made with love');
    expect(declined).toHaveTextContent('Declined');
    expect(declined).not.toHaveTextContent('Step');
  });

  it('hides the expected date once a request is over', async () => {
    requests = [{ ...BEE, status: 'cancelled' }];
    renderApp('/me/requests', as());
    expect(await screen.findByRole('article')).toHaveTextContent('Cancelled');
    expect(screen.getByText('1 request')).toBeInTheDocument();
    expect(screen.queryByText(/Expected by/)).toBeNull();
  });

  it('still lists a request whose design or shop is gone', async () => {
    requests = [{ ...BEE, design: null, shop: null }];
    renderApp('/me/requests', as());
    expect(await screen.findByRole('link', { name: 'Design no longer available' })).toHaveAttribute(
      'href',
      '/track/RQ-1042-x7k2',
    );
    expect(screen.getByText(/This shop is no longer available/)).toBeInTheDocument();
  });

  it('points to the crocheters and the design library when there are none', async () => {
    requests = [];
    const { container } = renderApp('/me/requests', as());
    expect(await screen.findByText('No requests yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Choose a crocheter' })).toHaveAttribute(
      'href',
      '/crocheters',
    );
    expect(screen.getByRole('link', { name: 'Browse the design library' })).toHaveAttribute(
      'href',
      '/designs',
    );
    await expectNoA11yViolations(container);
  });

  it('has pages, and an old link past the end shows the last one', async () => {
    pages = 2;
    const { router } = renderApp('/me/requests?page=9', as());
    await waitFor(() => expect(router.state.location.search).toBe('?page=2'));
    await screen.findAllByRole('article');
    expect(screen.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Page 1' })).toHaveAttribute('href', '/me/requests');
  });

  it('offers to try again when the list can’t be loaded', async () => {
    status = 400;
    const user = userEvent.setup();
    renderApp('/me/requests', as());
    const retry = await screen.findByRole('button', { name: /try again/i });
    status = 200;
    await user.click(retry);
    expect(await screen.findAllByRole('article')).toHaveLength(2);
  });

  it('asks guests to sign in and does not call the API', async () => {
    const { router } = renderApp('/me/requests');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(calls.filter((c) => c.includes('/requests/mine'))).toEqual([]);
  });

  it('is in the account menu for customers only', async () => {
    const user = userEvent.setup();
    const { router, unmount } = renderApp('/c/meera-loops', as());
    await user.click(await screen.findByRole('button', { name: /Asha/ }));
    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'My requests' }));
    expect(router.state.location.pathname).toBe('/me/requests');
    unmount();

    renderApp('/c/meera-loops', as('crocheter'));
    await user.click(await screen.findByRole('button', { name: /Asha/ }));
    expect(screen.queryByRole('link', { name: 'My requests' })).toBeNull();
  });

  it('shows a request sent a moment ago', async () => {
    requests = [BEE];
    const user = userEvent.setup();
    const { router } = renderApp('/me/requests', as());
    expect(await screen.findAllByRole('article')).toHaveLength(1);

    await router.navigate('/c/meera-loops/custom');
    await fill(user, await screen.findByLabelText(/What would you like/), CUSTOM.description);
    await fill(user, screen.getByLabelText(/Your name/), 'Asha');
    await fill(user, screen.getByLabelText(/WhatsApp or Instagram/), '+91 98000 11111');
    await user.click(screen.getByRole('button', { name: 'Send custom request' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(CUSTOM.trackingPath));

    await router.navigate('/me/requests');
    expect(await screen.findByRole('link', { name: 'Your custom piece' })).toBeInTheDocument();
  });
});
