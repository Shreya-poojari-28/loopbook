import { expect, test } from '@playwright/test';
import { BEE, BEE_PAGE, CATEGORIES, listOf, TOTE, USERS } from './data.js';
import { fakeApi } from './fakeApi.js';
import { signedIn } from './session.js';

const library = ({ url }) => {
  const q = url.searchParams.get('q')?.toLowerCase();
  const category = url.searchParams.get('category');
  return listOf(
    [BEE, TOTE].filter(
      (d) =>
        (!q || d.title.toLowerCase().includes(q)) && (!category || d.category.slug === category),
    ),
  );
};
const BROWSE = {
  'GET /designs': library,
  'GET /categories': () => CATEGORIES,
  'GET /designs/little-bee': () => BEE_PAGE,
  'GET /designs/little-bee/shops': () => [],
};

test('a visitor searches and filters the library, and opens a design', async ({ page }) => {
  await fakeApi(page, BROWSE);
  await page.goto('/designs');
  await expect(page.getByText('2 designs')).toBeVisible();

  await page.getByRole('button', { name: 'Bags', exact: true }).click();
  await expect(page).toHaveURL(/category=bags/);
  await expect(page.getByRole('link', { name: /Sunny Tote/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Little Bee/ })).toHaveCount(0);

  await page.goto('/designs');
  const search = page.getByRole('searchbox', { name: 'Search designs' });
  await search.fill('bee');
  await search.press('Enter');
  await expect(page).toHaveURL(/q=bee/);
  await expect(page.getByText('1 design for “bee”')).toBeVisible();

  await page.getByRole('link', { name: /Little Bee/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Little Bee' })).toBeVisible();
  // The search is still there on the way back.
  await page.goBack();
  await expect(search).toHaveValue('bee');
});

test('a guest who saves a design signs in and comes back to it', async ({ page }) => {
  await fakeApi(page, {
    ...BROWSE,
    'POST /auth/login': () => ({ user: USERS.customer, accessToken: 't' }),
  });
  await page.goto('/designs?category=amigurumi');
  await page.getByRole('button', { name: 'Save Little Bee' }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByLabel('Email').fill('ananya@example.com');
  await page.getByLabel('Password', { exact: true }).fill('test-password');
  await page.getByRole('button', { name: 'Sign in as customer' }).click();
  await expect(page).toHaveURL(/\/designs\?category=amigurumi$/);
  await expect(page.getByRole('button', { name: /Ananya/ })).toBeVisible();
});

test('a customer saves a design, finds it under Saved designs and removes it', async ({ page }) => {
  let saved = [];
  await fakeApi(page, {
    ...BROWSE,
    ...(await signedIn(page, 'customer')),
    'GET /users/me/favourites': () => listOf(saved),
    'POST /users/me/favourites/d1': () => {
      saved = [BEE];
      return { data: { designId: 'd1' } };
    },
    'DELETE /users/me/favourites/d1': () => {
      saved = [];
      return { data: { designId: 'd1' } };
    },
  });
  await page.goto('/designs');
  await page.getByRole('button', { name: 'Save Little Bee' }).click();
  const remove = page.getByRole('button', { name: 'Saved. Remove Little Bee from saved designs' });
  await expect(remove).toBeVisible();

  await page.getByRole('button', { name: /Ananya/ }).click();
  await page.getByRole('banner').getByRole('link', { name: 'Saved designs' }).click();
  await expect(page).toHaveURL(/\/me\/favourites$/);
  await remove.click();
  await expect(page.getByText('No saved designs yet.')).toBeVisible();
  expect(saved).toEqual([]);
});
