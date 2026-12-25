import { expect, test } from '@playwright/test';
import { BEE_PAGE, SHOP, USERS } from './data.js';
import { fakeApi } from './fakeApi.js';

const CODE = 'RQ-1042-X7K2';
const PATH = ['sent', 'accepted', 'paid', 'in_progress', 'shipped', 'finished'];
const tabOf = (status) => (status === 'sent' ? 'new' : status === 'finished' ? 'done' : 'active');

/** One order kept in memory, shown to both sides like the real API does. */
function fakeOrder() {
  let order = null;
  const at = '2026-12-20T10:00:00.000Z';
  const base = () => ({
    number: 1042,
    trackingCode: CODE,
    trackingPath: `/track/${CODE}`,
    type: 'design',
    status: order.status,
    createdAt: at,
    design: { id: 'd1', title: 'Little Bee', slug: 'little-bee', cover: null },
    custom: null,
    options: order.options,
    price: 449,
    expectedBy: null,
  });
  const inbox = () => ({
    ...base(),
    id: 'r1',
    updatedAt: at,
    customer: { name: order.customer.name, whatsapp: order.customer.whatsapp },
    completedRows: [],
    timeline: [],
    allowedNext: PATH.slice(PATH.indexOf(order.status) + 1).slice(0, 1),
  });
  return {
    'GET /shops/meera-loops': () => SHOP,
    'GET /designs/little-bee': () => BEE_PAGE,
    'GET /shops/me': () => ({ handle: 'meera-loops', shopPath: '/c/meera-loops' }),
    'POST /auth/login': () => ({ user: USERS.crocheter, accessToken: 't' }),
    'POST /shops/meera-loops/requests': ({ body }) => {
      order = { ...body, status: 'sent' };
      return { status: 201, data: base() };
    },
    [`GET /track/${CODE}`]: () => ({
      ...base(),
      trackingUrl: `http://localhost:4180/track/${CODE}`,
      customerName: order.customer.name,
      steps: PATH.map((status, i) => ({
        status,
        done: i <= PATH.indexOf(order.status),
        current: status === order.status,
        at: null,
      })),
      closed: null,
      shop: { handle: SHOP.handle, displayName: SHOP.displayName },
      contact: { whatsappUrl: 'https://wa.me/919800000000', instagramUrl: null, message: 'Hi!' },
      paymentNote: order.status === 'sent' ? null : 'UPI: meera@example',
    }),
    'GET /requests/inbox': ({ url }) => {
      const counts = { new: 0, active: 0, done: 0 };
      if (order) counts[tabOf(order.status)] = 1;
      const shown = order && tabOf(order.status) === url.searchParams.get('status');
      return {
        data: shown ? [inbox()] : [],
        meta: { page: 1, limit: 20, total: shown ? 1 : 0, pages: 1, counts },
      };
    },
    'PATCH /requests/r1/status': ({ body }) => {
      order.status = body.status;
      return inbox();
    },
  };
}

test(
  'an order goes from request to finished, seen by both the customer and the crocheter',
  { tag: '@main' },
  async ({ browser }) => {
    test.slow(); // two people and six page loads
    const api = fakeOrder();
    // Two people, each in their own browser session.
    const customer = await (await browser.newContext()).newPage();
    const crocheter = await (await browser.newContext()).newPage();
    await fakeApi(customer, api);
    const sent = await fakeApi(crocheter, api);

    await test.step('the customer sends a request', async () => {
      await customer.goto('/designs/little-bee?shop=meera-loops');
      await customer.getByRole('button', { name: 'Request this design' }).click();
      const dialog = customer.getByRole('dialog', { name: 'Request Little Bee' });
      await dialog.getByLabel(/Your name/).fill('Ananya');
      await dialog.getByLabel(/WhatsApp or Instagram/).fill('+91 98000 11111');
      await dialog.getByRole('button', { name: 'Send request' }).click();
      await expect(customer).toHaveURL(new RegExp(`/track/${CODE}$`));
      await expect(
        customer.getByText('Payment details appear here once Meera accepts.'),
      ).toBeVisible();
    });

    await test.step('the crocheter signs in and finds it in the inbox', async () => {
      await crocheter.goto('/login?as=crocheter');
      await crocheter.getByLabel('Email').fill('meera@example.com');
      await crocheter.getByLabel('Password', { exact: true }).fill('test-password');
      await crocheter.getByRole('button', { name: 'Sign in as crocheter' }).click();
      await expect(crocheter).toHaveURL(/\/inbox$/);
      await expect(crocheter.getByRole('article', { name: /Little Bee/ })).toContainText('Ananya');
    });

    const current = customer.locator('[aria-current="step"]');
    const customerSees = async (step) => {
      await customer.reload();
      await expect(current).toContainText(step);
    };

    await test.step('accepting shows the customer how to pay', async () => {
      await crocheter.getByRole('button', { name: 'Accept', exact: true }).click();
      await crocheter.getByRole('button', { name: /^In progress/ }).click();
      await expect(crocheter.getByRole('button', { name: 'Mark as paid' })).toBeVisible();
      await customerSees('Accepted');
      await expect(customer.getByText('UPI: meera@example')).toBeVisible();
    });

    await test.step('each next step reaches the customer', async () => {
      await crocheter.getByRole('button', { name: 'Mark as paid' }).click();
      await expect(crocheter.getByRole('button', { name: 'Start making' })).toBeVisible();
      await customerSees('Paid');
      await crocheter.getByRole('button', { name: 'Start making' }).click();
      await expect(crocheter.getByRole('button', { name: 'Mark shipped or ready' })).toBeVisible();
      await customerSees('Being made');
      await crocheter.getByRole('button', { name: 'Mark shipped or ready' }).click();
      await expect(crocheter.getByRole('button', { name: 'Mark finished' })).toBeVisible();
      await customerSees('Shipped or ready');
      await crocheter.getByRole('button', { name: 'Mark finished' }).click();
      await expect(crocheter.getByText('Nothing in progress right now.')).toBeVisible();
      await customerSees('Finished');
    });

    expect(
      sent.filter((s) => s.key === 'PATCH /requests/r1/status').map((s) => s.body.status),
    ).toEqual(PATH.slice(1));
    await customer.context().close();
    await crocheter.context().close();
  },
);
