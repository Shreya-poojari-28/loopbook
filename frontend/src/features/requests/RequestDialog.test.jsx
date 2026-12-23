// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fill } from '@/test/fill.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const DESIGN = {
  id: 'd1',
  slug: 'little-bee',
  title: 'Little Bee',
  description: 'A small bee.',
  images: [],
  category: { name: 'Amigurumi', slug: 'amigurumi' },
  difficulty: 'easy',
  estimatedHours: 3,
  finishedSize: '8 cm tall',
  materials: [],
  tags: [],
  original: null,
  status: 'published',
};
const SHOP = {
  handle: 'meera-loops',
  displayName: 'Meera’s Loops',
  bio: null,
  city: 'Pune',
  instagram: null,
  hasWhatsapp: true,
  custom: { accepting: false },
  designs: [{ id: 'd1', slug: 'little-bee', title: 'Little Bee', price: 449, deliveryDays: 6 }],
};
const CONFIRMATION = {
  number: 1042,
  trackingCode: 'RQ-1042-x7k2',
  trackingPath: '/track/RQ-1042-x7k2',
  status: 'sent',
};

const TRACKED = {
  ...CONFIRMATION,
  type: 'design',
  trackingUrl: 'https://loopbook.netlify.app/track/RQ-1042-x7k2',
  createdAt: '2026-12-20T10:00:00.000Z',
  customerName: 'Ananya',
  design: { id: 'd1', title: 'Little Bee', slug: 'little-bee', cover: null },
  custom: null,
  options: {},
  price: 449,
  expectedBy: null,
  steps: [{ status: 'sent', done: true, current: true, at: null }],
  closed: null,
  shop: { handle: 'meera-loops', displayName: 'Meera’s Loops' },
  contact: { whatsappUrl: 'https://wa.me/1', instagramUrl: null, message: 'Hi Meera’s Loops!' },
  paymentNote: null,
};

let shop;
let post;
let sent;

beforeEach(() => {
  shop = structuredClone(SHOP);
  sent = [];
  post = () => jsonResponse(201, { success: true, data: CONFIRMATION });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input, init) => {
      const request = input instanceof Request ? input : new Request(input, init);
      const url = request.url;
      if (request.method === 'POST' && url.includes('/shops/meera-loops/requests')) {
        sent.push(await request.json());
        return post();
      }
      if (url.includes('/shops/meera-loops'))
        return jsonResponse(200, { success: true, data: shop });
      if (url.includes('/track/RQ-1042-x7k2')) {
        return jsonResponse(200, { success: true, data: TRACKED });
      }
      if (url.includes('/designs/little-bee/shops')) {
        return jsonResponse(200, { success: true, data: [] });
      }
      if (url.includes('/designs/little-bee')) {
        return jsonResponse(200, { success: true, data: DESIGN });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'Nope' } });
    }),
  );
});

const guest = { auth: { status: 'signedOut', user: null, accessToken: null } };
const openDialog = async (user) => {
  renderApp('/designs/little-bee?shop=meera-loops', guest);
  await user.click(await screen.findByRole('button', { name: 'Request this design' }));
  return within(await screen.findByRole('dialog', { name: 'Request Little Bee' }));
};

describe('requesting a design from a shop', () => {
  // A whole flow through the real app in React's dev build: about 1.5 s alone, but 2.5–4.7 s while
  // every other test file runs too, which is too close to the 5 s default.
  it(
    'shows the shop’s price on the design and sends a request without an account',
    { timeout: 15_000 },
    async () => {
      const user = userEvent.setup();
      renderApp('/designs/little-bee?shop=meera-loops', guest);
      const offer = within(
        await screen.findByRole('region', { name: /Made to order by Meera’s Loops/ }),
      );
      expect(offer.getByText('₹449')).toBeInTheDocument();
      expect(offer.getByText(/ready in about 6 days/)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '← Meera’s Loops' })).toHaveAttribute(
        'href',
        '/c/meera-loops',
      );
      // The "find a crocheter's shop" box for guests isn't needed here.
      expect(screen.queryByText('Want this made for you?')).not.toBeInTheDocument();

      await user.click(offer.getByRole('button', { name: 'Request this design' }));
      const dialog = within(await screen.findByRole('dialog', { name: 'Request Little Bee' }));
      expect(
        dialog.getByText(/From Meera’s Loops · ₹449 · ready in about 6 days/),
      ).toBeInTheDocument();
      expect(dialog.getByLabelText(/Size/)).toHaveAttribute('placeholder', 'Standard: 8 cm tall');
      expect(dialog.getByLabelText(/Your name/)).toHaveFocus();

      await fill(user, dialog.getByLabelText(/Your name/), 'Ananya');
      await fill(user, dialog.getByLabelText(/WhatsApp or Instagram/), '+91 98000 11111');
      await fill(user, dialog.getByLabelText(/Colour/), 'Yellow and black');
      await fill(user, dialog.getByLabelText(/Notes for Meera/), 'A birthday gift');
      await user.click(dialog.getByRole('button', { name: 'Send request' }));

      expect(
        await screen.findByRole('region', { name: 'Request sent to Meera' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1, name: 'Little Bee' })).toBeInTheDocument();
      expect(sent).toEqual([
        {
          design: 'd1',
          customer: { name: 'Ananya', whatsapp: '919800011111' },
          options: { colour: 'Yellow and black', notes: 'A birthday gift' },
        },
      ]);
    },
  );

  it('checks the form before sending', async () => {
    const user = userEvent.setup();
    const dialog = await openDialog(user);
    await user.type(dialog.getByLabelText(/WhatsApp or Instagram/), '98000 11111');
    await user.click(dialog.getByRole('button', { name: 'Send request' }));
    expect(await dialog.findByText('Your name is required')).toBeInTheDocument();
    expect(dialog.getByText('Add the country code, e.g. +91 98765 43210')).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  it('shows the API’s field errors and when the design is no longer offered', async () => {
    const user = userEvent.setup();
    post = () =>
      jsonResponse(400, {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Check the form',
          fields: { 'options.colour': 'Colour can be at most 60 characters' },
        },
      });
    const dialog = await openDialog(user);
    await user.type(dialog.getByLabelText(/Your name/), 'Ananya');
    await user.type(dialog.getByLabelText(/WhatsApp or Instagram/), '@ananya');
    await user.click(dialog.getByRole('button', { name: 'Send request' }));
    expect(await dialog.findByText('Colour can be at most 60 characters')).toBeInTheDocument();

    post = () =>
      jsonResponse(400, {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Check the form',
          fields: { design: "This shop doesn't offer this design right now" },
        },
      });
    await user.click(dialog.getByRole('button', { name: 'Send request' }));
    expect(
      await dialog.findByText('Meera’s Loops doesn’t offer this design right now.'),
    ).toBeInTheDocument();
    expect(sent[0].customer).toEqual({ name: 'Ananya', instagram: 'ananya' });
  });

  it('shows the rate limit message', async () => {
    const user = userEvent.setup();
    post = () =>
      jsonResponse(429, {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'You have sent a lot of requests. Please try again in an hour.',
        },
      });
    const dialog = await openDialog(user);
    await user.type(dialog.getByLabelText(/Your name/), 'Ananya');
    await user.type(dialog.getByLabelText(/WhatsApp or Instagram/), '@ananya');
    await user.click(dialog.getByRole('button', { name: 'Send request' }));
    expect(
      await dialog.findByText('You have sent a lot of requests. Please try again in an hour.'),
    ).toBeInTheDocument();
  });

  it('is a normal library page when the shop doesn’t offer the design', async () => {
    shop.designs = [];
    renderApp('/designs/little-bee?shop=meera-loops', guest);
    expect(await screen.findByRole('region', { name: 'Who can make this' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('link', { name: '← Meera’s Loops' })).toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: 'Request this design' })).not.toBeInTheDocument();
  });
});
