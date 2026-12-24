// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';

const steps = (status, at = {}) =>
  ['sent', 'accepted', 'paid', 'in_progress', 'shipped', 'finished'].map((s, i, all) => ({
    status: s,
    done: all.indexOf(status) >= i,
    current: s === status,
    at: at[s] ?? null,
  }));

const MESSAGE =
  'Hi Meera’s Loops! I just requested *Little Bee* (yellow). Request RQ-1042: https://loopbook.netlify.app/track/RQ-1042-x7k2m9qa';

const REQUEST = {
  number: 1042,
  trackingCode: 'RQ-1042-x7k2m9qa',
  trackingPath: '/track/RQ-1042-x7k2m9qa',
  trackingUrl: 'https://loopbook.netlify.app/track/RQ-1042-x7k2m9qa',
  type: 'design',
  status: 'sent',
  createdAt: '2026-12-20T10:00:00.000Z',
  customerName: 'Ananya',
  design: { id: 'd1', title: 'Little Bee', slug: 'little-bee', cover: null },
  custom: null,
  options: { colour: 'yellow', notes: 'A birthday gift' },
  price: 449,
  deliveryDays: 6,
  expectedBy: null,
  steps: steps('sent', { sent: '2026-12-20T10:00:00.000Z' }),
  closed: null,
  timeline: [],
  shop: { handle: 'meera-loops', displayName: 'Meera’s Loops' },
  contact: {
    whatsapp: '919800011111',
    whatsappUrl: `https://wa.me/919800011111?text=${encodeURIComponent(MESSAGE)}`,
    instagram: 'meera.loops',
    instagramUrl: 'https://instagram.com/meera.loops',
    message: MESSAGE,
  },
  paymentNote: null,
};

let request;

beforeEach(() => {
  request = structuredClone(REQUEST);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input) => {
      const url = String(input.url ?? input);
      if (url.includes('/track/RQ-1042-x7k2m9qa')) {
        return jsonResponse(200, { success: true, data: request });
      }
      return jsonResponse(404, {
        success: false,
        error: { code: 'NOT_FOUND', message: 'No request with this tracking code' },
      });
    }),
  );
});

const guest = { auth: { status: 'signedOut', user: null, accessToken: null } };
const open = async (options = {}) => {
  renderApp({ pathname: '/track/RQ-1042-x7k2m9qa', ...options }, guest);
  await screen.findByRole('heading', { level: 1 });
};

describe('TrackPage', () => {
  it('shows the request, its status and how to reach the maker', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 1, name: 'Little Bee' })).toBeInTheDocument();
    expect(screen.getByText('Request RQ-1042 · for Ananya')).toBeInTheDocument();
    expect(document.title).toBe('Request RQ-1042 · Loopbook');
    expect(screen.getByText('loopbook.netlify.app/track/RQ-1042-x7k2m9qa')).toBeInTheDocument();
    // Only right after sending.
    expect(screen.queryByRole('region', { name: /sent to Meera/ })).not.toBeInTheDocument();

    const status = within(screen.getByRole('region', { name: 'Status' }));
    const items = status.getAllByRole('listitem');
    expect(items).toHaveLength(6);
    expect(items[0]).toHaveAttribute('aria-current', 'step');
    expect(items[0]).toHaveTextContent('Sent20 Dec(done)');
    expect(items[0]).toHaveTextContent(
      'Meera has your request. Message them to confirm the details.',
    );
    expect(items[2]).toHaveTextContent('Paid(not yet)');
    expect(status.getAllByText('Now')).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Now');

    const what = within(screen.getByRole('region', { name: 'What you asked for' }));
    expect(what.getByText('₹449')).toBeInTheDocument();
    expect(what.getByText('yellow')).toBeInTheDocument();
    expect(what.getByText('“A birthday gift”')).toBeInTheDocument();

    const shop = within(screen.getByRole('region', { name: 'Meera’s Loops' }));
    expect(shop.getByRole('link', { name: 'Meera’s Loops' })).toHaveAttribute(
      'href',
      '/c/meera-loops',
    );
    expect(shop.getByText('Payment details appear here once Meera accepts.')).toBeInTheDocument();
    expect(shop.getByRole('link', { name: 'Continue on WhatsApp' })).toHaveAttribute(
      'href',
      REQUEST.contact.whatsappUrl,
    );
    expect(shop.getByRole('link', { name: 'Message Meera on Instagram' })).toHaveAttribute(
      'href',
      'https://instagram.com/meera.loops',
    );
    await expectNoA11yViolations();
  });

  it('greets the customer right after sending, with the message ready to send', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    await open({ state: { sent: { number: 1042 } } });
    const banner = within(screen.getByRole('region', { name: 'Request sent to Meera' }));
    expect(banner.getByText(MESSAGE)).toBeInTheDocument();
    await user.click(banner.getByRole('button', { name: 'Copy message' }));
    expect(writeText).toHaveBeenCalledWith(MESSAGE);
    expect(await screen.findByText('Message copied')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(writeText).toHaveBeenLastCalledWith(REQUEST.trackingUrl);
  });

  it('shows how to pay and the expected date once accepted', async () => {
    request = {
      ...request,
      status: 'accepted',
      expectedBy: '2026-12-27T10:00:00.000Z',
      steps: steps('accepted', {
        sent: '2026-12-20T10:00:00.000Z',
        accepted: '2026-12-21T10:00:00.000Z',
      }),
      paymentNote: 'UPI: meera@okbank',
    };
    await open();
    expect(screen.getByText('· Expected by 27 Dec')).toBeInTheDocument();
    expect(screen.getByText('UPI: meera@okbank')).toBeInTheDocument();
    const items = within(screen.getByRole('region', { name: 'Status' })).getAllByRole('listitem');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(items[0]).not.toHaveAttribute('aria-current');
    expect(items[1]).toHaveTextContent('Meera accepted. Pay using the details below');
  });

  it('shows a declined request with the maker’s note and no payment details', async () => {
    request = {
      ...request,
      status: 'declined',
      closed: {
        status: 'declined',
        at: '2026-12-21T10:00:00.000Z',
        note: 'Fully booked this month',
      },
    };
    await open({ state: { sent: { number: 1042 } } });
    const status = within(screen.getByRole('region', { name: 'Status' }));
    expect(status.getByText('Meera can’t take this request (21 Dec)')).toBeInTheDocument();
    expect(status.getByText('“Fully booked this month”')).toBeInTheDocument();
    expect(status.getByRole('link', { name: 'Choose another crocheter' })).toHaveAttribute(
      'href',
      '/crocheters',
    );
    expect(status.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByText(/Payment details appear/)).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /sent to Meera/ })).not.toBeInTheDocument();
  });

  it('shows a custom request with its photos, budget and agreed price', async () => {
    request = {
      ...request,
      type: 'custom',
      design: null,
      options: {},
      price: null,
      custom: {
        description: 'A bear like the photo, in my dog’s colours',
        references: [
          { url: 'https://res.cloudinary.com/x/image/upload/v1/loopbook/refs/a.jpg', alt: '' },
        ],
        link: 'https://pinterest.com/pin/1',
        size: 'About 15 cm',
        budgetMin: 800,
        budgetMax: 1200,
        neededBy: '2027-01-15T00:00:00.000Z',
      },
    };
    await open({ state: { sent: {} } });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your custom piece' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Request RQ-1042 · Custom · for Ananya')).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Custom request sent to Meera' }),
    ).toBeInTheDocument();
    const what = within(screen.getByRole('region', { name: 'What you asked for' }));
    expect(what.getByText('A bear like the photo, in my dog’s colours')).toBeInTheDocument();
    expect(what.getByRole('img', { name: 'Reference photo' })).toBeInTheDocument();
    expect(
      what.getByText('Size: About 15 cm · Budget: ₹800 – ₹1,200 · Needed by 15 Jan 2027'),
    ).toBeInTheDocument();
    expect(what.getByText('The agreed price appears here once Meera accepts.')).toBeInTheDocument();
    expect(
      screen.getByText('Meera has your request. Message them to agree the price and date.'),
    ).toBeInTheDocument();
  });

  it('shows the not-found page for an unknown code', async () => {
    renderApp('/track/RQ-1-nope', guest);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'We couldn’t find that page' }),
    ).toBeInTheDocument();
  });
});
