import { expect, test } from '@playwright/test';
import { fakeApi } from './fakeApi.js';

// Netlify pins this badge over the live site, bottom right.
const BADGE = { width: 196, height: 63 };

test('the Netlify badge covers nothing in the footer', async ({ page }) => {
  await fakeApi(page, {});
  await page.goto('/nope');
  const footer = page.getByRole('contentinfo');
  // Measure once the page is all there: on a slow computer the footer can still move.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(footer.getByRole('link', { name: 'Sign in or join' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 640, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const edge = await page.evaluate(() => document.documentElement.clientWidth);
    for (const item of await footer.locator('a, button, p').all()) {
      const box = await item.boundingBox();
      const clear =
        box.x + box.width <= edge - BADGE.width || box.y + box.height <= 700 - BADGE.height;
      expect(clear, `${await item.textContent()} at ${width}px`).toBe(true);
    }
  }
});
