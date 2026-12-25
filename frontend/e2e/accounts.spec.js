import { expect, test } from '@playwright/test';
import { failure, listOf, USERS } from './data.js';
import { fakeApi } from './fakeApi.js';
import { signedIn } from './session.js';

test('a new crocheter signs up, then signs out', async ({ page }) => {
  const sent = await fakeApi(page, {
    'POST /auth/register': () => ({
      status: 201,
      data: { user: USERS.crocheter, accessToken: 't' },
    }),
    'GET /requests/inbox': () => listOf([], { counts: { new: 0, active: 0, done: 0 } }),
    'GET /shops/me': () => ({ data: null }),
    'POST /auth/logout': () => ({ data: null }),
  });
  await page.goto('/register');
  await page.getByText('I make and sell').click();
  await page.getByLabel('Your name or shop name').fill('Meera');
  await page.getByLabel('Email').fill('meera@example.com');
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Create my shop' }).click();
  await expect(page.getByText('Use at least 8 characters')).toBeVisible();
  await page.getByLabel('Password', { exact: true }).fill('long-enough');
  await page.getByRole('button', { name: 'Create my shop' }).click();
  await expect(page).toHaveURL(/\/inbox$/);
  expect(sent.find((s) => s.key === 'POST /auth/register').body).toMatchObject({
    role: 'crocheter',
    name: 'Meera',
    email: 'meera@example.com',
  });

  await page.getByRole('button', { name: /Meera/ }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('You’re signed out.')).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toBeVisible();
});

test('a wrong password shows the API’s message and stays on the page', async ({ page }) => {
  await fakeApi(page, {
    'POST /auth/login': () => failure(401, 'INVALID_CREDENTIALS', 'Wrong email or password'),
  });
  await page.goto('/login');
  await page.getByLabel('Email').fill('ananya@example.com');
  await page.getByLabel('Password', { exact: true }).fill('not-this-one');
  await page.getByRole('button', { name: 'Sign in as customer' }).click();
  await expect(page.getByRole('alert')).toContainText('Wrong email or password');
  await expect(page).toHaveURL(/\/login$/);
});

test('a forgotten password is changed from the emailed link', async ({ page }) => {
  const sent = await fakeApi(page, {
    'POST /auth/forgot-password': () => ({ message: 'ok' }),
    'POST /auth/reset-password': () => ({ message: 'ok' }),
    'POST /auth/logout': () => ({ data: null }),
  });
  await page.goto('/login');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await page.getByLabel('Email').fill('ananya@example.com');
  await page.getByRole('button', { name: 'Email me a link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

  await page.goto('/reset-password#token=abc_-123');
  await page.getByLabel('New password').fill('brand-new-pass');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('Password changed. Sign in with the new one.')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  expect(sent.find((s) => s.key === 'POST /auth/reset-password').body).toEqual({
    token: 'abc_-123',
    password: 'brand-new-pass',
  });
});

test('pages stay closed to people they aren’t for', async ({ browser }) => {
  await test.step('guests sign in first', async () => {
    const page = await browser.newPage();
    await fakeApi(page, {});
    await page.goto('/inbox');
    await expect(page).toHaveURL(/\/login\?next=%2Finbox$/);
    await page.close();
  });
  await test.step('customers can’t open the inbox, and the admin area looks missing', async () => {
    const page = await browser.newPage();
    const sent = await fakeApi(page, await signedIn(page, 'customer'));
    await page.goto('/inbox');
    await expect(page.getByRole('heading', { name: 'This page is for crocheters' })).toBeVisible();
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'We couldn’t find that page' })).toBeVisible();
    expect(sent.filter((s) => /admin|inbox/.test(s.key))).toEqual([]);
    await page.close();
  });
});
