import { expect, test } from '@playwright/test';
import { BEE, CATEGORIES, listOf } from './data.js';
import { fakeApi } from './fakeApi.js';
import { signedIn } from './session.js';

test('an admin edits a draft and publishes it', { tag: '@main' }, async ({ page }) => {
  let design = {
    ...BEE,
    category: 'c1',
    description: '',
    images: [
      {
        url: 'https://res.cloudinary.com/x/image/upload/v1/loopbook/bee.png',
        publicId: 'loopbook/bee',
        alt: 'Yellow crochet bee',
      },
    ],
    materials: [],
    video: null,
    pattern: {
      abbreviations: [],
      sections: [{ title: 'Body', rows: [{ label: 'R1', text: '6 sc in magic ring' }] }],
      notes: '',
    },
    terminology: 'US',
    status: 'draft',
    owner: null,
  };
  const sent = await fakeApi(page, {
    ...(await signedIn(page, 'admin')),
    'GET /categories': () => CATEGORIES,
    'GET /admin/designs/d1': () => design,
    'PATCH /designs/d1': ({ body }) => {
      design = { ...design, ...body, video: null };
      return design;
    },
  });
  await page.goto('/admin/designs/d1/edit');
  await expect(page.getByRole('heading', { level: 1, name: 'Little Bee' })).toBeVisible();
  await page.getByLabel(/^Title/).fill('Little Honey Bee');
  await expect(page.getByText('Unsaved changes')).toBeVisible();
  await page.getByRole('button', { name: 'Publish', exact: true }).click();

  await expect(page.getByText('Design published')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Move to drafts' })).toBeVisible();
  expect(sent.find((s) => s.key === 'PATCH /designs/d1').body).toMatchObject({
    title: 'Little Honey Bee',
    status: 'published',
  });
});

test('a crocheter shares an original and an admin approves it', async ({ browser }) => {
  let review = 'none';
  const original = () => ({
    ...BEE,
    id: 'o1',
    slug: 'cloud-pouch',
    title: 'Cloud Pouch',
    status: 'published',
    visibility: review === 'none' ? 'shop' : 'library',
    review,
    reviewReason: null,
    patternPrivate: false,
    hidden: null,
    price: 699,
    deliveryDays: 5,
    inShop: true,
  });
  const forReview = () => ({
    ...original(),
    description: 'A zip pouch.',
    hasVideo: false,
    sections: ['Front'],
    owner: { id: 'u2', name: 'Meera', email: 'meera@example.com', handle: 'meera-loops' },
    submittedAt: '2026-12-18T10:00:00.000Z',
    reviewedAt: null,
    reviewedBy: null,
  });
  const api = {
    'GET /shops/me': () => ({ handle: 'meera-loops', shopPath: '/c/meera-loops', offerings: [] }),
    'GET /designs/mine': () => [original()],
    'POST /designs/mine/o1/share': () => {
      review = 'pending';
      return original();
    },
    'GET /admin/reviews': ({ url }) =>
      listOf(url.searchParams.get('review') === review ? [forReview()] : []),
    'PATCH /admin/reviews/o1': ({ body }) => {
      review = body.decision === 'approve' ? 'approved' : 'rejected';
      return { id: 'o1', review };
    },
  };
  const crocheter = await browser.newPage();
  await fakeApi(crocheter, { ...api, ...(await signedIn(crocheter, 'crocheter')) });
  await crocheter.goto('/shop/designs');
  const pouch = crocheter.getByRole('article', { name: 'Cloud Pouch' });
  await pouch.getByRole('button', { name: 'Share with library' }).click();
  await crocheter.getByRole('button', { name: 'Send for review' }).click();
  await expect(pouch.getByText('Library: waiting for review')).toBeVisible();

  const admin = await browser.newPage();
  await fakeApi(admin, { ...api, ...(await signedIn(admin, 'admin')) });
  await admin.goto('/admin/reviews');
  const waiting = admin.getByRole('article', { name: 'Cloud Pouch' });
  await waiting.getByRole('button', { name: 'Approve' }).click();
  await admin.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();
  await expect(admin.getByText('“Cloud Pouch” is in the library now')).toBeVisible();
  await expect(waiting).toHaveCount(0);
  expect(review).toBe('approved');
  await crocheter.close();
  await admin.close();
});
