// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const MEERA = {
  handle: 'meera-loops',
  displayName: 'Meera’s Loops',
  city: 'Pune',
  bio: 'Small-batch amigurumi.',
  designCount: 2,
  startingPrice: 449,
  acceptsCustom: true,
  covers: [{ url: 'https://res.cloudinary.com/x/image/upload/v1/loopbook/a.png', alt: 'A bee' }],
};
const PRIYA = {
  handle: 'priya',
  displayName: 'Priya',
  city: null,
  bio: null,
  designCount: 1,
  startingPrice: null,
  acceptsCustom: false,
  covers: [],
};
const DESIGN = {
  id: 'd1',
  slug: 'little-bee',
  title: 'Little Bee',
  description: 'A bee.',
  images: [],
  materials: [],
  tags: [],
  difficulty: 'easy',
  status: 'published',
  original: null,
  kit: {},
};
const maker = (n, over) => ({
  handle: `maker-${n}`,
  displayName: `Maker ${n}`,
  city: null,
  price: 100 * n,
  deliveryDays: n,
  ...over,
});

let design;
let makers;
let shops;
let pages;
let calls;

beforeEach(() => {
  design = DESIGN;
  makers = [maker(1, { city: 'Pune' }), maker(2)];
  shops = [MEERA, PRIYA];
  pages = 1;
  calls = [];
  const ok = (data, meta) => jsonResponse(200, { success: true, data, ...(meta ? { meta } : {}) });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const url = new URL(req.url);
      const path = url.pathname.replace('/api/v1', '');
      calls.push(path + url.search);
      if (path === '/shops' && shops) {
        const page = Number(url.searchParams.get('page'));
        return ok(shops, { page, limit: 12, total: shops.length, pages });
      }
      if (path === '/designs/little-bee') return ok(design);
      if (path === '/designs/little-bee/shops' && makers) return ok(makers);
      if (path === '/shops/maker-1') {
        return ok({
          ...PRIYA,
          handle: 'maker-1',
          displayName: 'Maker 1',
          custom: { accepting: false },
          designs: [{ ...DESIGN, price: 100, deliveryDays: 1 }],
        });
      }
      return jsonResponse(500, { success: false, error: { code: 'X', message: 'It broke' } });
    }),
  );
});

describe('choosing a crocheter', () => {
  it('starts on the home page and lists shops that open', { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.click(await screen.findByRole('link', { name: 'Choose a crocheter' }));

    const list = within(await screen.findByRole('list', { name: 'Crocheters' }));
    const [meera, priya] = list.getAllByRole('link');
    expect(meera).toHaveAttribute('href', '/c/meera-loops');
    expect(meera).toHaveTextContent('Pune');
    expect(meera).toHaveTextContent('2 designs');
    expect(meera).toHaveTextContent('Takes custom orders');
    expect(meera).toHaveTextContent('from ₹449');
    expect(priya).toHaveTextContent('1 design');
    expect(priya).not.toHaveTextContent(/from|custom/);
    // Photos in the window, or a drawn display for a shop without any.
    expect(meera.querySelectorAll('img')).toHaveLength(1);
    expect(priya.querySelector('img')).toBeNull();
    expect(document.title).toBe('Choose a crocheter · Loopbook');
    await expectNoA11yViolations();
  });

  it('has pages with their own address', async () => {
    pages = 3;
    renderApp('/crocheters?page=2');
    const nav = within(await screen.findByRole('navigation', { name: 'Pages' }));
    expect(calls).toContain('/shops?page=2');
    expect(nav.getByRole('link', { name: 'Page 3' })).toHaveAttribute('href', '/crocheters?page=3');
  });

  it('ignores a page number that makes no sense', async () => {
    renderApp('/crocheters?page=-4');
    await screen.findByRole('list', { name: 'Crocheters' });
    expect(calls).toContain('/shops?page=1');
  });

  it('leads back from past the last page', async () => {
    shops = [];
    renderApp('/crocheters?page=9');
    expect(await screen.findByRole('link', { name: 'Back to the first page' })).toHaveAttribute(
      'href',
      '/crocheters',
    );
  });

  it('says when nobody is taking orders, and when loading fails', async () => {
    shops = [];
    const { unmount } = renderApp('/crocheters');
    expect(
      await screen.findByRole('heading', { name: 'No crocheters are taking orders yet.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse designs' })).toHaveAttribute(
      'href',
      '/designs',
    );
    await expectNoA11yViolations();
    unmount();

    shops = null;
    renderApp('/crocheters');
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('who can make a design', () => {
  const region = async () =>
    within(await screen.findByRole('region', { name: 'Who can make this' }));

  it('offers each crocheter’s price, and choosing one shows their offer', async () => {
    const user = userEvent.setup();
    renderApp('/designs/little-bee');
    const first = await (await region()).findByRole('link', { name: /Maker 1/ });
    expect(first).toHaveTextContent('Pune · ready in about 1 day');
    expect(first).toHaveTextContent('₹100');
    await expectNoA11yViolations();

    await user.click(first);
    expect(
      await screen.findByRole('region', { name: 'Made to order by Maker 1' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Who can make this' })).toBeNull();
  });

  it('never offers other crocheters on a link from a shop', async () => {
    renderApp('/designs/little-bee?shop=maker-1');
    await screen.findByRole('button', { name: 'Request this design' });
    expect(calls).not.toContain('/designs/little-bee/shops');
  });

  it('has the price at the top, leading to the crocheters or the offer', async () => {
    const { unmount } = renderApp('/designs/little-bee');
    expect(await screen.findByRole('link', { name: 'From ₹100' })).toHaveAttribute(
      'href',
      '#makers',
    );
    unmount();
    renderApp('/designs/little-bee?shop=maker-1');
    const link = await screen.findByRole('link', { name: /^₹\d+ ?Request$/ });
    expect(link).toHaveAttribute('href', '#shop-offer');
    await userEvent.click(link);
    expect(screen.getByRole('heading', { name: 'Made to order by Maker 1' })).toHaveFocus();
  });

  it('shows five first, then all', async () => {
    const user = userEvent.setup();
    makers = Array.from({ length: 7 }, (_, i) => maker(i + 1));
    renderApp('/designs/little-bee');
    const makersRegion = await region();
    const showAll = await makersRegion.findByRole('button', { name: 'Show all 7' });
    expect(makersRegion.getAllByRole('link')).toHaveLength(5);
    await user.click(showAll);
    expect(makersRegion.getAllByRole('link')).toHaveLength(7);
  });

  it('explains when no one is listed', async () => {
    makers = [];
    const { unmount } = renderApp('/designs/little-bee');
    expect(await screen.findByText(/No crocheter lists this design yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all crocheters' })).toHaveAttribute(
      'href',
      '/crocheters',
    );
    unmount();

    design = { ...DESIGN, original: { id: 'u9', name: 'Priya' } };
    renderApp('/designs/little-bee');
    expect(await screen.findByText(/This is Priya’s own design/)).toBeInTheDocument();
  });

  it('keeps the design page when the list can’t load', async () => {
    makers = null;
    renderApp('/designs/little-bee');
    expect(await (await region()).findByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Little Bee' })).toBeInTheDocument();
  });
});
