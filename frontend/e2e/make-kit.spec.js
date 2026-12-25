import { expect, test } from '@playwright/test';
import { KIT } from './data.js';
import { fakeApi } from './fakeApi.js';
import { signedIn } from './session.js';

// The app only accepts ids shaped like the database's.
const ORDER = 'aaaaaaaaaaaaaaaaaaaaaaaa';

test(
  'a crocheter follows the pattern and the ticked rows are kept',
  { tag: '@main' },
  async ({ page }) => {
    let rows = [];
    await fakeApi(page, {
      ...(await signedIn(page, 'crocheter')),
      'GET /designs/little-bee/kit': () => KIT,
      [`GET /requests/${ORDER}/progress`]: () => ({ completedRows: rows }),
      [`PATCH /requests/${ORDER}/progress`]: ({ body }) => {
        rows = [...(body.set ?? rows), ...(body.add ?? [])].filter(
          (r) => !body.remove?.includes(r),
        );
        return { completedRows: rows };
      },
    });
    await page.goto(`/designs/little-bee/kit?request=${ORDER}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Little Bee' })).toBeVisible();
    await expect(page.getByText('Yellow DK yarn')).toBeVisible();

    const first = page.getByRole('button', { name: /R1 6 sc in magic ring/ });
    const bar = page.getByRole('progressbar', { name: 'Rows done' });
    await first.click();
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await expect(bar).toHaveAttribute('aria-valuetext', '1 of 2 rows done');
    await expect.poll(() => rows).toEqual(['Body-R1']);

    // From the account, not this device: the saved copy here is gone after this.
    await page.evaluate(() => localStorage.clear());
    await page.evaluate(() => localStorage.setItem('loopbook:has-session', '1'));
    await page.reload();
    await expect(first).toHaveAttribute('aria-pressed', 'true');
  },
);
