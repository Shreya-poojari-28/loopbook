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
};
const SHOP = {
  handle: 'meera-loops',
  displayName: 'Meera’s Loops',
  bio: null,
  city: 'Pune',
  instagram: null,
  hasWhatsapp: true,
  custom: { accepting: false },
  designs: [{ ...BEE, price: 449, deliveryDays: 6 }],
};

test(
  'a customer without a shop link finds a crocheter, both ways',
  { tag: '@main' },
  async ({ page }) => {
    await fakeApi(page, {
      'GET /shops': () => [
        {
          handle: 'meera-loops',
          displayName: 'Meera’s Loops',
          city: 'Pune',
          bio: null,
          designCount: 1,
          startingPrice: 449,
          acceptsCustom: false,
          covers: [],
        },
      ],
      'GET /shops/meera-loops': () => SHOP,
      'GET /designs/little-bee': () => ({
        ...BEE,
        description: 'A small bee.',
        images: [],
        materials: [],
        status: 'published',
        kit: {},
      }),
      'GET /designs/little-bee/shops': () => [
        {
          handle: 'meera-loops',
          displayName: 'Meera’s Loops',
          city: 'Pune',
          price: 449,
          deliveryDays: 6,
        },
      ],
    });
    const request = page.getByRole('button', { name: 'Request this design' });

    // Crocheter first, from the home page.
    await page.goto('/');
    await page.getByRole('link', { name: 'Choose a crocheter' }).click();
    await page.getByRole('link', { name: /Meera’s Loops/ }).click();
    await expect(page).toHaveURL(/\/c\/meera-loops$/);
    await page.getByRole('link', { name: /Little Bee/ }).click();
    await expect(request).toBeVisible();

    // Design first.
    await page.goto('/designs/little-bee');
    await page.getByRole('link', { name: /Meera’s Loops/ }).click();
    await expect(page).toHaveURL(/\/designs\/little-bee\?shop=meera-loops$/);
    await expect(request).toBeVisible();
  },
);
