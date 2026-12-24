// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';

const SHOP = {
  handle: 'meera-loops',
  displayName: 'Meera’s Loops',
  bio: null,
  city: 'Pune',
  instagram: null,
  hasWhatsapp: true,
  custom: { accepting: true, startingPrice: 499, note: 'Small toys take about two weeks.' },
  designs: [],
};
const TRACKED = {
  number: 1050,
  trackingCode: 'RQ-1050-abcdefgh',
  trackingPath: '/track/RQ-1050-abcdefgh',
  trackingUrl: 'https://loopbook.netlify.app/track/RQ-1050-abcdefgh',
  type: 'custom',
  status: 'sent',
  createdAt: '2026-12-20T10:00:00.000Z',
  customerName: 'Ananya',
  design: null,
  custom: { description: 'A bear like the photo', references: [] },
  options: {},
  price: null,
  expectedBy: null,
  steps: [{ status: 'sent', done: true, current: true, at: null }],
  closed: null,
  shop: { handle: 'meera-loops', displayName: 'Meera’s Loops' },
  contact: { whatsappUrl: 'https://wa.me/1', instagramUrl: null, message: 'Hi!' },
  paymentNote: null,
};

let shop;
let post;
let sent;

/**
 * jsdom's Request can't carry a FormData with files under Vitest ("cannot read the bytes
 * of a jsdom Blob"), so requests here keep their body as it was given.
 */
class PlainRequest {
  constructor(url, init = {}) {
    this.url = String(url);
    this.method = (init.method ?? 'GET').toUpperCase();
    this.headers = new Headers(init.headers);
    this.body = init.body ?? null;
    this.signal = init.signal;
    this.credentials = init.credentials;
  }

  clone() {
    return this;
  }
}

beforeEach(() => {
  shop = structuredClone(SHOP);
  sent = [];
  post = () => jsonResponse(201, { success: true, data: TRACKED });
  let n = 0;
  vi.stubGlobal(
    'URL',
    Object.assign(globalThis.URL, {
      createObjectURL: vi.fn(() => `blob:photo-${(n += 1)}`),
      revokeObjectURL: vi.fn(),
    }),
  );
  vi.stubGlobal('Request', PlainRequest);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input, init) => {
      const request = typeof input === 'string' ? new PlainRequest(input, init) : input;
      if (request.method === 'POST' && request.url.includes('/custom-requests')) {
        sent.push(request.body);
        return post();
      }
      if (request.url.includes('/track/RQ-1050')) {
        return jsonResponse(200, { success: true, data: TRACKED });
      }
      if (request.url.includes('/shops/meera-loops')) {
        return jsonResponse(200, { success: true, data: shop });
      }
      return jsonResponse(404, {
        success: false,
        error: { code: 'NOT_FOUND', message: 'Shop not found' },
      });
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

const guest = { auth: { status: 'signedOut', user: null, accessToken: null } };
const png = (name, size = 1000) => {
  const f = new File(['x'], name, { type: 'image/png' });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};
const open = async () => {
  renderApp('/c/meera-loops/custom', guest);
  await screen.findByRole('heading', { level: 1, name: 'Describe what you’d like made' });
};

describe('CustomRequestPage', () => {
  it(
    'sends a description, photos and details, then shows the tracking page',
    { timeout: 15_000 },
    async () => {
      const user = userEvent.setup();
      await open();
      expect(screen.getByRole('link', { name: '← Meera’s Loops' })).toHaveAttribute(
        'href',
        '/c/meera-loops',
      );
      const how = within(screen.getByRole('complementary', { name: 'How custom orders work' }));
      expect(how.getByText('“Small toys take about two weeks.”')).toBeInTheDocument();
      expect(how.getByText(/Custom pieces start from ₹499/)).toBeInTheDocument();

      await user.type(
        screen.getByLabelText(/What would you like/),
        'A bear like the photo, in my dog’s colours',
      );
      const picker = screen.getByLabelText(/Add photo/);
      await user.upload(picker, [png('bear.png'), png('dog.png')]);
      expect(screen.getByRole('img', { name: 'Reference photo 1: bear.png' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Remove bear.png' }));
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:photo-1');
      expect(screen.getByRole('img', { name: 'Reference photo 1: dog.png' })).toBeInTheDocument();

      await user.type(screen.getByLabelText(/Size/), 'About 15 cm');
      await user.selectOptions(screen.getByLabelText(/Budget/), '₹700 – ₹1,200');
      await user.type(screen.getByLabelText(/Your name/), 'Ananya');
      await user.type(screen.getByLabelText(/WhatsApp or Instagram/), '+91 98000 11111');
      await user.click(screen.getByRole('button', { name: 'Send custom request' }));

      expect(
        await screen.findByRole('region', { name: 'Custom request sent to Meera' }),
      ).toBeInTheDocument();
      const body = sent[0];
      expect(Object.fromEntries([...body.entries()].filter(([k]) => k !== 'photos'))).toEqual({
        name: 'Ananya',
        whatsapp: '919800011111',
        description: 'A bear like the photo, in my dog’s colours',
        size: 'About 15 cm',
        budgetMin: '700',
        budgetMax: '1200',
      });
      expect(body.getAll('photos').map((f) => f.name)).toEqual(['dog.png']);
      await expectNoA11yViolations();
    },
  );

  it('fills the colours from the quick picks, next to what was typed', async () => {
    const user = userEvent.setup();
    await open();
    const box = screen.getByRole('textbox', { name: /Colours/ });
    await user.type(box, 'dusty blue');
    const pink = screen.getByRole('button', { name: 'Pink' });
    await user.click(pink);
    expect(box).toHaveValue('dusty blue, Pink');
    expect(pink).toHaveAttribute('aria-pressed', 'true');
    await user.click(pink);
    expect(box).toHaveValue('dusty blue');
    expect(pink).toHaveAttribute('aria-pressed', 'false');
  });

  it('is in three named parts, and says when the request is on its way', async () => {
    const user = userEvent.setup();
    let answer;
    post = () => new Promise((resolve) => (answer = resolve));
    await open();
    for (const name of ['Your idea', 'The details', 'How to reach you']) {
      expect(screen.getByRole('group', { name })).toBeInTheDocument();
    }
    await user.type(screen.getByLabelText(/What would you like/), 'A bear in a scarf');
    await user.click(screen.getByRole('button', { name: 'White' }));
    await user.type(screen.getByLabelText(/Your name/), 'Ananya');
    await user.type(screen.getByLabelText(/WhatsApp or Instagram/), '@ananya');
    await user.click(screen.getByRole('button', { name: 'Send custom request' }));
    expect(await screen.findByText('Sending your request…')).toBeInTheDocument();
    expect(sent[0].get('colours')).toBe('White');
    answer(jsonResponse(500, { success: false, error: { code: 'X', message: 'Oh no' } }));
    expect(await screen.findByText('Oh no')).toBeInTheDocument();
    expect(screen.queryByText('Sending your request…')).not.toBeInTheDocument();
  });

  it('refuses photos of the wrong kind or size, and a fourth photo', async () => {
    const user = userEvent.setup({ applyAccept: false });
    await open();
    const picker = screen.getByLabelText(/Add photo/);
    const gif = new File(['x'], 'cat.gif', { type: 'image/gif' });
    await user.upload(picker, [gif, png('huge.png', 6 * 1024 * 1024)]);
    const photos = within(screen.getByRole('group', { name: /Reference photos/ }));
    expect(photos.getByRole('alert')).toHaveTextContent(
      'cat.gif is not a JPG, PNG or WebP photo. huge.png is over 5 MB',
    );
    await user.upload(picker, [png('1.png'), png('2.png'), png('3.png'), png('4.png')]);
    expect(screen.getAllByRole('img', { name: /Reference photo/ })).toHaveLength(3);
    expect(photos.getByRole('alert')).toHaveTextContent('Add at most 3 photos');
    // Full: the picker is gone until one is removed.
    expect(screen.queryByLabelText(/Add photo/)).not.toBeInTheDocument();
  });

  it('checks the form first, and shows the API’s errors on their fields', async () => {
    const user = userEvent.setup();
    await open();
    await user.click(screen.getByRole('button', { name: 'Send custom request' }));
    expect(await screen.findByText('Describe what you’d like')).toBeInTheDocument();
    expect(screen.getByText('Your name is required')).toBeInTheDocument();
    expect(sent).toHaveLength(0);

    post = () =>
      jsonResponse(400, {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Check the form',
          fields: { 'photos.0': 'bear.png is not a jpg, png or webp image', budgetMax: 'Too high' },
        },
      });
    await user.type(screen.getByLabelText(/What would you like/), 'A bear like the photo');
    await user.type(screen.getByLabelText(/Your name/), 'Ananya');
    await user.type(screen.getByLabelText(/WhatsApp or Instagram/), '@ananya');
    await user.click(screen.getByRole('button', { name: 'Send custom request' }));
    expect(await screen.findByText('bear.png is not a jpg, png or webp image')).toBeInTheDocument();
    expect(screen.getByText('Too high')).toBeInTheDocument();

    post = () =>
      jsonResponse(409, {
        success: false,
        error: {
          code: 'CUSTOM_CLOSED',
          message: "This maker isn't taking custom orders right now",
        },
      });
    await user.click(screen.getByRole('button', { name: 'Send custom request' }));
    expect(
      await screen.findByText('Meera isn’t taking custom orders right now.'),
    ).toBeInTheDocument();
  });

  it('says so when the shop isn’t taking custom orders', async () => {
    shop.custom = { accepting: false };
    renderApp('/c/meera-loops/custom', guest);
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Meera isn’t taking custom orders right now',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See the designs' })).toHaveAttribute(
      'href',
      '/c/meera-loops',
    );
    expect(screen.queryByRole('button', { name: 'Send custom request' })).not.toBeInTheDocument();
  });

  it('shows the not-found page for an unknown shop', async () => {
    renderApp('/c/nobody-here/custom', guest);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'We couldn’t find that page' }),
    ).toBeInTheDocument();
  });
});
