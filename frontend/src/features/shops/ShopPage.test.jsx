// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';

const card = (over) => ({
  id: 'd1',
  slug: 'little-bee',
  title: 'Little Bee',
  cover: null,
  category: { name: 'Amigurumi', slug: 'amigurumi' },
  difficulty: 'easy',
  estimatedHours: 3,
  tags: [],
  original: null,
  publishedAt: '2026-01-01T00:00:00.000Z',
  price: 449,
  deliveryDays: 6,
  ...over,
});

const SHOP = {
  handle: 'meera-loops',
  displayName: 'Meera’s Loops',
  bio: 'Small-batch amigurumi from Pune.',
  city: 'Pune',
  instagram: 'meera.loops',
  hasWhatsapp: true,
  custom: { accepting: true, startingPrice: 499, note: null },
  designs: [
    card(),
    card({
      id: 'd2',
      slug: 'lotus-keychain',
      title: 'Lotus Keychain',
      original: { id: 'u1', name: 'Meera' },
      price: 1249,
      deliveryDays: 1,
    }),
  ],
};

let shop;
let calls;

beforeEach(() => {
  shop = structuredClone(SHOP);
  calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input) => {
      const url = String(input.url ?? input);
      calls.push(url);
      if (url.includes('/shops/meera-loops'))
        return jsonResponse(200, { success: true, data: shop });
      if (url.includes('/shops/')) {
        return jsonResponse(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Shop not found' },
        });
      }
      if (url.includes('/designs/little-bee')) {
        return jsonResponse(200, {
          success: true,
          data: { ...card(), description: 'A bee.', images: [], materials: [], kit: {} },
        });
      }
      return jsonResponse(500, { success: false, error: { code: 'X', message: 'Unexpected' } });
    }),
  );
});

const guest = { auth: { status: 'signedOut', user: null, accessToken: null } };

describe('ShopPage', () => {
  it('shows the crocheter, how ordering works and the designs with prices', async () => {
    renderApp('/c/meera-loops', guest);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Meera’s Loops' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Crochet shop · Pune')).toBeInTheDocument();
    expect(screen.getByText('Small-batch amigurumi from Pune.')).toBeInTheDocument();
    expect(document.title).toBe('Meera’s Loops · Loopbook');

    const about = within(screen.getByRole('list', { name: 'About this shop' }));
    expect(about.getByRole('link', { name: '@meera.loops' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/meera.loops/',
    );
    expect(about.getByText('2 designs')).toBeInTheDocument();
    expect(about.getByText('Takes custom orders')).toBeInTheDocument();

    const how = within(screen.getByRole('region', { name: 'How ordering works' }));
    expect(how.getByText('Pick a design, or ask for your own')).toBeInTheDocument();
    expect(how.getByText('No account needed. It goes straight to Meera.')).toBeInTheDocument();

    const designs = within(screen.getByRole('region', { name: 'Designs' }));
    const bee = designs.getByRole('link', { name: /Little Bee/ });
    expect(bee).toHaveAttribute('href', '/designs/little-bee?shop=meera-loops');
    expect(within(bee).getByText('₹449')).toBeInTheDocument();
    expect(within(bee).getByText('Ready in 6 days')).toBeInTheDocument();
    const lotus = designs.getByRole('link', { name: /Lotus Keychain/ });
    expect(within(lotus).getByText('₹1,249')).toBeInTheDocument();
    expect(within(lotus).getByText('Ready in 1 day')).toBeInTheDocument();
    expect(within(lotus).getByText('Original by Meera')).toBeInTheDocument();

    const custom = designs.getByRole('link', { name: /Request something custom/ });
    expect(custom).toHaveAttribute('href', '/c/meera-loops/custom');
    expect(within(custom).getByText('from ₹499')).toBeInTheDocument();
    expect(
      within(custom).getByText('Share reference photos and Meera will make it for you.'),
    ).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('leaves out custom orders and Instagram when the crocheter has none', async () => {
    shop = {
      ...shop,
      instagram: null,
      bio: null,
      city: null,
      custom: { accepting: false },
      designs: [card()],
    };
    renderApp('/c/meera-loops', guest);
    await screen.findByRole('heading', { level: 1, name: 'Meera’s Loops' });
    expect(screen.getByText('Crochet shop')).toBeInTheDocument();
    expect(screen.getByText('1 design')).toBeInTheDocument();
    expect(screen.queryByText(/Takes custom orders/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^@/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /Request something custom/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Pick a design')).toBeInTheDocument();
  });

  it('says so when the shop has nothing on offer yet', async () => {
    shop = { ...shop, custom: { accepting: false }, designs: [] };
    renderApp('/c/meera-loops', guest);
    expect(
      await screen.findByText('Meera’s Loops hasn’t added any designs yet. Check back soon.'),
    ).toBeInTheDocument();
  });

  it('still offers custom orders when there are no designs', async () => {
    shop = {
      ...shop,
      designs: [],
      custom: { accepting: true, startingPrice: null, note: 'Toys only.' },
    };
    renderApp('/c/meera-loops', guest);
    const custom = await screen.findByRole('link', { name: /Request something custom/ });
    expect(within(custom).getByText('Toys only.')).toBeInTheDocument();
    expect(within(custom).queryByText(/^from/)).not.toBeInTheDocument();
  });

  it('shows the not-found page for an unknown shop', async () => {
    renderApp('/c/nobody-here', guest);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'We couldn’t find that page' }),
    ).toBeInTheDocument();
    expect(calls.some((u) => u.includes('/shops/nobody-here'))).toBe(true);
  });

  it('takes the reader back to the shop from a design', async () => {
    const user = userEvent.setup();
    renderApp('/c/meera-loops', guest);
    await user.click(await screen.findByRole('link', { name: /Little Bee/ }));
    const back = await screen.findByRole('link', { name: '← Meera’s Loops' });
    expect(back).toHaveAttribute('href', '/c/meera-loops');
    await user.click(back);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Meera’s Loops' }),
    ).toBeInTheDocument();
  });
});
