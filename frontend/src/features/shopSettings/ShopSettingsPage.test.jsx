// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fill } from '@/test/fill.js';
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
  ...over,
});

const SHOP = {
  handle: 'meera-loops',
  displayName: 'Meera’s Loops',
  bio: 'Small-batch amigurumi.',
  city: 'Pune',
  whatsapp: '919800011111',
  instagram: null,
  paymentNote: 'UPI: meera@okbank',
  custom: { accepting: true, startingPrice: 499, note: null },
  offerings: [
    { design: card(), price: 449, deliveryDays: 6, active: true, available: true },
    {
      design: card({ id: 'd2', slug: 'old-tote', title: 'Old Tote' }),
      price: 899,
      deliveryDays: 10,
      active: true,
      available: false,
    },
  ],
  shopPath: '/c/meera-loops',
};

let shop;
let calls;
let nextError;

beforeEach(() => {
  shop = structuredClone(SHOP);
  calls = [];
  nextError = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input) => {
      const url = new URL(input.url);
      const path = url.pathname.replace('/api/v1', '');
      if (path === '/shops/me' && input.method === 'GET') {
        return jsonResponse(200, { success: true, data: shop });
      }
      if (path === '/shops/me' && input.method === 'PATCH') {
        const body = await input.json();
        calls.push({ method: 'PATCH', body });
        if (nextError)
          return jsonResponse(nextError.status, { success: false, error: nextError.error });
        shop = {
          ...(shop ?? { offerings: [] }),
          ...body,
          whatsapp: body.whatsapp?.replace(/\D/g, '') ?? null,
          shopPath: `/c/${body.handle}`,
        };
        return jsonResponse(200, { success: true, data: shop });
      }
      if (path === '/shops/me/offerings') {
        const body = await input.json();
        calls.push({ method: 'PUT', body });
        if (nextError)
          return jsonResponse(nextError.status, { success: false, error: nextError.error });
        shop.offerings = body.offerings.map((o) => ({
          ...o,
          design: card({ id: o.design, title: o.design === 'd3' ? 'Daisy Coaster' : 'Little Bee' }),
          available: true,
        }));
        return jsonResponse(200, { success: true, data: shop.offerings });
      }
      if (path === '/designs') {
        const items = [card(), card({ id: 'd3', slug: 'daisy-coaster', title: 'Daisy Coaster' })];
        return jsonResponse(200, {
          success: true,
          data: items,
          meta: { page: 1, limit: 12, total: 2, pages: 1 },
        });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'Nope' } });
    }),
  );
});

const crocheter = {
  auth: {
    status: 'signedIn',
    user: { id: 'u1', name: 'Meera Joshi', role: 'crocheter' },
    accessToken: 't',
  },
};
const details = () => within(screen.getByRole('form', { name: 'Shop details' }));
const findDetails = async () =>
  within(await screen.findByRole('form', { name: 'Shop details' }, { timeout: 5_000 }));
const designs = () => within(screen.getByRole('form', { name: 'Designs you make' }));
const row = (name) => within(designs().getByRole('group', { name }));

describe('ShopSettingsPage', () => {
  it('shows the shop details, link and designs', async () => {
    renderApp('/shop/settings', crocheter);
    expect(await screen.findByRole('heading', { name: 'My shop' })).toBeInTheDocument();
    expect((await findDetails()).getByLabelText(/Shop name/)).toHaveValue('Meera’s Loops');
    expect(screen.getByText(/\/c\/meera-loops$/)).toBeInTheDocument();
    expect(details().getByLabelText(/WhatsApp number/)).toHaveValue('+919800011111');
    expect(details().getByLabelText(/Starting price/)).toHaveValue('499');
    expect(row('Little Bee').getByLabelText('Price (₹)')).toHaveValue('449');
    expect(
      row('Old Tote').getByText('No longer in the library, so it’s not shown in your shop.'),
    ).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('saves the shop details and clears emptied fields', async () => {
    const user = userEvent.setup();
    renderApp('/shop/settings', crocheter);
    await user.clear((await findDetails()).getByLabelText(/City/));
    await fill(user, details().getByLabelText(/Instagram/), '@meera.loops');
    await user.click(details().getByRole('button', { name: 'Save shop details' }));
    expect(await screen.findByText('Shop saved')).toBeInTheDocument();
    expect(calls[0].body).toMatchObject({
      handle: 'meera-loops',
      city: null,
      instagram: '@meera.loops',
      custom: { accepting: true, startingPrice: 499, note: null },
    });
  });

  it('can take the shop out of the list of crocheters', async () => {
    const user = userEvent.setup();
    renderApp('/shop/settings', crocheter);
    const listed = (await findDetails()).getByRole('checkbox', {
      name: /Show my shop in the list/,
    });
    expect(listed).toBeChecked(); // shops from before the setting are listed
    await user.click(listed);
    await user.click(details().getByRole('button', { name: 'Save shop details' }));
    expect(await screen.findByText('Shop saved')).toBeInTheDocument();
    expect(calls[0].body.listed).toBe(false);
    expect(listed).not.toBeChecked();
  });

  it('puts the API’s field errors under their fields', async () => {
    const user = userEvent.setup();
    nextError = {
      status: 409,
      error: {
        code: 'CONFLICT',
        message: 'That handle is taken',
        fields: { handle: 'is already taken, please pick another' },
      },
    };
    renderApp('/shop/settings', crocheter);
    const handle = (await findDetails()).getByLabelText(/Shop link/);
    await user.clear(handle);
    await user.type(handle, 'priya');
    await user.click(details().getByRole('button', { name: 'Save shop details' }));
    expect(
      await details().findByText('That handle is taken. Try another one.'),
    ).toBeInTheDocument();

    nextError = {
      status: 422,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Check the fields',
        fields: { whatsapp: 'Add the country code, e.g. +91 98765 43210' },
      },
    };
    await user.clear(handle);
    await user.type(handle, 'meera-loops');
    await user.click(details().getByRole('button', { name: 'Save shop details' }));
    expect(
      await details().findByText('Add the country code, e.g. +91 98765 43210'),
    ).toBeInTheDocument();
  });

  it('checks fields before saving', async () => {
    const user = userEvent.setup();
    renderApp('/shop/settings', crocheter);
    const handle = (await findDetails()).getByLabelText(/Shop link/);
    await user.clear(handle);
    await user.type(handle, 'Bad Handle!');
    await user.clear(details().getByLabelText(/Starting price/));
    await user.type(details().getByLabelText(/Starting price/), '4.50');
    await user.click(details().getByRole('button', { name: 'Save shop details' }));
    expect(
      await details().findByText('Use 3–30 lowercase letters, numbers and single hyphens'),
    ).toBeInTheDocument();
    expect(details().getByText('Use whole rupees, e.g. 600')).toBeInTheDocument();
    expect(calls).toEqual([]);
  });

  it('sets up a new shop', async () => {
    const user = userEvent.setup();
    shop = null;
    renderApp('/shop/settings', crocheter);
    expect(
      await screen.findByRole('heading', { name: 'Let’s open your shop' }),
    ).toBeInTheDocument();
    expect((await findDetails()).getByLabelText(/Shop name/)).toHaveValue('Meera Joshi');
    expect(screen.queryByRole('form', { name: 'Designs you make' })).not.toBeInTheDocument();
    await user.click(details().getByRole('button', { name: 'Create my shop' }));
    expect(await details().findByText('Pick a handle for your shop link')).toBeInTheDocument();

    await user.type(details().getByLabelText(/Shop link/), 'meera-makes');
    expect(details().getByText(/\/c\/meera-makes$/)).toBeInTheDocument();
    await user.click(details().getByRole('button', { name: 'Create my shop' }));
    expect(
      await screen.findByText('Your shop is ready. Now add the designs you make.'),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'My shop' })).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Designs you make' })).toBeInTheDocument();
    expect(calls[0].body).toMatchObject({ handle: 'meera-makes', displayName: 'Meera Joshi' });
  });

  it('shows the shop banner as it is typed', async () => {
    const user = userEvent.setup();
    renderApp('/shop/settings', crocheter);
    await findDetails();
    const preview = within(screen.getByRole('region', { name: 'How customers see it' }));
    expect(preview.getByText('1 design')).toBeInTheDocument(); // the other one isn’t showing
    await user.clear(details().getByLabelText(/Shop name/));
    expect(preview.getByText('Your shop name')).toBeInTheDocument();
    await user.type(details().getByLabelText(/Shop name/), 'Moon Loops');
    expect(preview.getByText('Moon Loops')).toBeInTheDocument();
    await user.click(details().getByRole('checkbox', { name: /Accepting custom orders/ }));
    expect(preview.queryByText('Takes custom orders')).not.toBeInTheDocument();
  });

  it('says whether the shop is in the list, and what is missing', async () => {
    const user = userEvent.setup();
    shop = { ...shop, whatsapp: null, custom: { accepting: false }, offerings: [] };
    renderApp('/shop/settings', crocheter);
    await findDetails();
    const glance = within(screen.getByRole('complementary', { name: 'Your shop at a glance' }));
    expect(glance.getByText('Not in the list of crocheters')).toBeInTheDocument();
    expect(glance.getByText('a WhatsApp number or Instagram')).toBeInTheDocument();

    // The checklist jumps to what's left, and goes once it's all there.
    const steps = within(screen.getByRole('list', { name: 'Opening your shop' }));
    expect(steps.getByText('(done)')).toBeInTheDocument();
    await user.click(steps.getByRole('button', { name: 'Add a way to reach you' }));
    expect(screen.getByRole('heading', { name: 'Contact' })).toHaveFocus();
    await expectNoA11yViolations();

    await fill(user, details().getByLabelText(/WhatsApp number/), '+91 98000 11111');
    await user.click(details().getByRole('checkbox', { name: /Accepting custom orders/ }));
    await user.click(details().getByRole('button', { name: 'Save shop details' }));
    expect(await glance.findByText('In the list of crocheters')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Opening your shop' })).not.toBeInTheDocument();
  });

  it('adds a design, reorders, hides and removes, then saves the list', async () => {
    const user = userEvent.setup();
    renderApp('/shop/settings', crocheter);
    await user.click(await screen.findByRole('button', { name: '+ Add designs' }));
    const picker = within(await screen.findByRole('dialog', { name: 'Add designs to your shop' }));
    expect(await picker.findByRole('button', { name: 'Little Bee added' })).toBeDisabled();
    await user.click(picker.getByRole('button', { name: 'Add Daisy Coaster' }));
    expect(picker.getByRole('button', { name: 'Daisy Coaster added' })).toBeDisabled();
    await user.click(picker.getByRole('button', { name: 'Done' }));

    await waitFor(() => expect(row('Daisy Coaster').getByLabelText('Price (₹)')).toHaveFocus());
    await user.click(designs().getByRole('button', { name: 'Save designs' }));
    expect(await row('Daisy Coaster').findByText('Enter a price')).toBeInTheDocument();
    expect(row('Daisy Coaster').getByText('Enter the days')).toBeInTheDocument();

    await user.type(row('Daisy Coaster').getByLabelText('Price (₹)'), '149');
    await user.type(row('Daisy Coaster').getByLabelText('Days to make'), '3');
    await user.click(designs().getByRole('button', { name: 'Move Daisy Coaster up' }));
    await user.click(designs().getByRole('button', { name: 'Remove Old Tote' }));
    await user.click(row('Little Bee').getByLabelText('Show in my shop'));
    await user.click(designs().getByRole('button', { name: 'Save designs' }));

    expect(await screen.findByText('Designs saved. Your shop shows them now.')).toBeInTheDocument();
    expect(calls).toEqual([
      {
        method: 'PUT',
        body: {
          offerings: [
            { design: 'd1', price: 449, deliveryDays: 6, active: false },
            { design: 'd3', price: 149, deliveryDays: 3, active: true },
          ],
        },
      },
    ]);
  });

  it('shows a design the API refused on its row', async () => {
    const user = userEvent.setup();
    nextError = {
      status: 422,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Check the fields',
        fields: { 'offerings.0.design': "You can't offer this design" },
      },
    };
    renderApp('/shop/settings', crocheter);
    const price = (await screen.findAllByLabelText('Price (₹)'))[0];
    await user.clear(price);
    await user.type(price, '500');
    await user.click(designs().getByRole('button', { name: 'Save designs' }));
    expect(await row('Little Bee').findByText("You can't offer this design")).toBeInTheDocument();
    expect(
      designs().getByText('Couldn’t save. Check the designs marked in red.'),
    ).toBeInTheDocument();
  });
});
