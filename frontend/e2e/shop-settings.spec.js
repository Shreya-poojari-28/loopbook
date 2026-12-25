import { expect, test } from '@playwright/test';
import { BEE } from './data.js';
import { fakeApi } from './fakeApi.js';
import { signedIn } from './session.js';

test('a crocheter changes their shop details', async ({ page }) => {
  let shop = {
    handle: 'meera-loops',
    displayName: 'Meera’s Loops',
    bio: null,
    city: 'Pune',
    whatsapp: '919800011111',
    instagram: null,
    paymentNote: null,
    custom: { accepting: true, startingPrice: 499, note: null },
    offerings: [{ design: BEE, price: 449, deliveryDays: 6, active: true, available: true }],
    shopPath: '/c/meera-loops',
  };
  await fakeApi(page, {
    ...(await signedIn(page, 'crocheter')),
    'GET /shops/me': () => shop,
    'PATCH /shops/me': ({ body }) => {
      shop = { ...shop, ...body, whatsapp: shop.whatsapp };
      return shop;
    },
  });
  await page.goto('/shop/settings');
  const details = page.getByRole('form', { name: 'Shop details' });
  await details.getByLabel(/City/).fill('Mumbai');
  await details.getByRole('button', { name: 'Save shop details' }).click();
  await expect(page.getByText('Shop saved')).toBeVisible();
  await page.reload();
  await expect(details.getByLabel(/City/)).toHaveValue('Mumbai');
});
