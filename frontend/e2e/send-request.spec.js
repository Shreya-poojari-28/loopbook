import { expect, test } from '@playwright/test';
import { fakeApi } from './fakeApi.js';

const BEE = {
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
};

const SHOP = {
  handle: 'meera-loops',
  displayName: 'Meera’s Loops',
  bio: 'Small-batch amigurumi from Pune.',
  city: 'Pune',
  instagram: null,
  hasWhatsapp: true,
  custom: { accepting: false },
  designs: [{ ...BEE, price: 449, deliveryDays: 6 }],
};

const DESIGN = {
  ...BEE,
  description: 'A small bee with striped wings.',
  images: [],
  finishedSize: '8 cm tall',
  materials: [],
  status: 'published',
  kit: {},
};

const CONFIRMATION = {
  number: 1042,
  trackingCode: 'RQ-1042-X7K2',
  trackingPath: '/track/RQ-1042-X7K2',
  status: 'sent',
};

const TRACKED = {
  ...CONFIRMATION,
  type: 'design',
  trackingUrl: 'http://localhost:4180/track/RQ-1042-X7K2',
  createdAt: '2026-12-20T10:00:00.000Z',
  customerName: 'Ananya',
  design: { id: 'd1', title: 'Little Bee', slug: 'little-bee', cover: null },
  custom: null,
  options: { colour: 'Yellow and black' },
  price: 449,
  expectedBy: null,
  steps: [
    { status: 'sent', done: true, current: true, at: '2026-12-20T10:00:00.000Z' },
    { status: 'accepted', done: false, current: false, at: null },
  ],
  closed: null,
  shop: { handle: 'meera-loops', displayName: 'Meera’s Loops' },
  contact: {
    whatsappUrl: 'https://wa.me/919800000000',
    instagramUrl: null,
    message: 'Hi Meera’s Loops! I sent request RQ-1042.',
  },
  paymentNote: null,
};

test(
  'a customer sends a request from a crocheter’s shop link',
  { tag: '@main' },
  async ({ page }) => {
    const sent = await fakeApi(page, {
      'GET /shops/meera-loops': () => SHOP,
      'GET /designs/little-bee': () => DESIGN,
      'POST /shops/meera-loops/requests': () => ({ status: 201, data: CONFIRMATION }),
      'GET /track/RQ-1042-X7K2': () => TRACKED,
    });

    // 1. The link the crocheter shared: their shop with prices.
    await page.goto('/c/meera-loops');
    await expect(page.getByRole('heading', { level: 1, name: 'Meera’s Loops' })).toBeVisible();
    await page.getByRole('link', { name: /Little Bee/ }).click();

    // 2. The design, with this shop's price and delivery time.
    await expect(page).toHaveURL(/\/designs\/little-bee\?shop=meera-loops$/);
    const offer = page.getByRole('region', { name: /Made to order by Meera’s Loops/ });
    await expect(offer.getByText('₹449')).toBeVisible();
    await offer.getByRole('button', { name: 'Request this design' }).click();

    // 3. The request form: no account needed.
    const dialog = page.getByRole('dialog', { name: 'Request Little Bee' });
    await expect(dialog.getByLabel(/Your name/)).toBeFocused();
    await dialog.getByLabel(/Your name/).fill('Ananya');
    await dialog.getByLabel(/WhatsApp or Instagram/).fill('+91 98000 11111');
    await dialog.getByLabel(/Colour/).fill('Yellow and black');
    await dialog.getByRole('button', { name: 'Send request' }).click();

    // 4. The tracking page, with the message ready to send to the maker.
    await expect(page).toHaveURL(/\/track\/RQ-1042-X7K2$/);
    await expect(page.getByRole('region', { name: 'Request sent to Meera' })).toBeVisible();
    await expect(page.getByText('RQ-1042', { exact: false }).first()).toBeVisible();

    const request = sent.find((s) => s.key === 'POST /shops/meera-loops/requests');
    expect(request.body).toEqual({
      design: 'd1',
      customer: { name: 'Ananya', whatsapp: '919800011111' },
      options: { colour: 'Yellow and black' },
    });
  },
);
