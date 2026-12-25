import { expect, test } from '@playwright/test';
import { SHOP } from './data.js';
import { fakeApi } from './fakeApi.js';

const CODE = 'RQ-1050-ABCD';
// The smallest PNG there is.
const PHOTO = {
  name: 'bear.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
  ),
};

test('a customer asks for a custom piece with a photo', async ({ page }) => {
  const request = {
    number: 1050,
    trackingCode: CODE,
    trackingPath: `/track/${CODE}`,
    trackingUrl: `http://localhost:4180/track/${CODE}`,
    type: 'custom',
    status: 'sent',
    createdAt: '2026-12-20T10:00:00.000Z',
    customerName: 'Ananya',
    design: null,
    custom: { description: 'A bear in a red scarf', references: [] },
    options: {},
    price: null,
    expectedBy: null,
    steps: [{ status: 'sent', done: true, current: true, at: null }],
    closed: null,
    shop: { handle: SHOP.handle, displayName: SHOP.displayName },
    contact: { whatsappUrl: 'https://wa.me/1', instagramUrl: null, message: 'Hi!' },
    paymentNote: null,
  };
  const sent = await fakeApi(page, {
    'GET /shops/meera-loops': () => SHOP,
    'POST /shops/meera-loops/custom-requests': () => ({ status: 201, data: request }),
    [`GET /track/${CODE}`]: () => request,
  });
  await page.goto('/c/meera-loops/custom');
  const send = page.getByRole('button', { name: 'Send custom request' });

  // Nothing goes out until the form is filled in.
  await send.click();
  await expect(page.getByLabel(/What would you like/)).toHaveAttribute('aria-invalid', 'true');
  expect(sent.filter((s) => s.key.startsWith('POST'))).toEqual([]);

  await page.getByLabel(/What would you like/).fill('A bear in a red scarf');
  await page.getByLabel(/Add photo/).setInputFiles(PHOTO);
  await expect(page.getByRole('img', { name: 'Reference photo 1: bear.png' })).toBeVisible();
  await page.getByLabel(/Your name/).fill('Ananya');
  await page.getByLabel(/WhatsApp or Instagram/).fill('+91 98000 11111');
  await send.click();

  await expect(page).toHaveURL(new RegExp(`/track/${CODE}$`));
  await expect(page.getByRole('region', { name: 'Custom request sent to Meera' })).toBeVisible();
  await expect(page.getByText('A bear in a red scarf')).toBeVisible();
});
