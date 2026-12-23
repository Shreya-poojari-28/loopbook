import { expect, test } from '@playwright/test';
import { fakeApi } from './fakeApi.js';

const DESIGN = {
  id: 'd1',
  title: 'Tulip Keychain',
  slug: 'tulip-keychain',
  description: '',
  category: 'c1',
  difficulty: 'easy',
  tags: [],
  images: [],
  materials: [],
  pattern: { abbreviations: [], sections: [], notes: '' },
  terminology: 'US',
  owner: null,
};
const BUTTONS = {
  draft: ['Save draft', 'Publish'],
  published: ['Move to drafts', 'Save changes'],
};

// Netlify pins this badge over the live site; it once covered the Publish button.
const addBadge = (page) =>
  page.evaluate(() => {
    const badge = document.createElement('div');
    badge.id = 'badge';
    badge.style.cssText =
      'position:fixed;right:0;bottom:0;width:196px;height:63px;z-index:2147483645;background:teal';
    document.body.append(badge);
  });

for (const [status, names] of Object.entries(BUTTONS)) {
  test(`the ${status} design's save buttons stay clear of the Netlify badge`, async ({ page }) => {
    await fakeApi(page, {
      'POST /auth/refresh': () => ({
        user: { id: 'a1', name: 'Shreya', role: 'admin' },
        accessToken: 't',
      }),
      'GET /categories': () => [{ id: 'c1', name: 'Keychain', slug: 'keychain', order: 1 }],
      'GET /admin/designs/d1': () => ({ ...DESIGN, status }),
    });
    // Signed in before: the app then restores the session on start-up.
    await page.addInitScript(() => localStorage.setItem('loopbook:has-session', '1'));
    await page.goto('/admin/designs/d1/edit');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await addBadge(page);

    for (const width of [320, 375, 640, 768, 1280]) {
      await page.setViewportSize({ width, height: 700 });
      for (const end of ['top', 'bottom']) {
        await page.evaluate((e) => scrollTo(0, e === 'top' ? 0 : document.body.scrollHeight), end);
        const badge = await page.locator('#badge').boundingBox();
        for (const name of names) {
          const button = await page.getByRole('button', { name, exact: true }).boundingBox();
          const clear = button.x + button.width <= badge.x || button.y + button.height <= badge.y;
          expect(clear, `${name} at ${width}px, ${end} of the page`).toBe(true);
        }
      }
      if (process.env.SHOTS)
        await page.screenshot({ path: `${process.env.SHOTS}/bar-${status}-${width}.png` });
    }
  });
}
