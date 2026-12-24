import { describe, expect, it } from 'vitest';
import { missingForList, shopReady } from './shopReady.js';

const SHOP = {
  whatsapp: '919800011111',
  custom: { accepting: false },
  offerings: [{ active: true, available: true }],
};

describe('shopReady', () => {
  it('has nothing ready before the shop exists', () => {
    expect(shopReady(null)).toMatchObject({ created: false, contact: false, all: false });
  });

  it('is ready with a contact and a design showing, or custom orders', () => {
    expect(shopReady(SHOP)).toMatchObject({ all: true, listed: true });
    expect(shopReady({ ...SHOP, offerings: [], custom: { accepting: true } }).all).toBe(true);
    expect(missingForList(SHOP)).toEqual([]);
  });

  it('doesn’t count designs customers can’t see', () => {
    const offerings = [
      { active: false, available: true },
      { active: true, available: false },
    ];
    expect(shopReady({ ...SHOP, offerings }).offer).toBe(false);
    expect(missingForList({ ...SHOP, whatsapp: null, offerings })).toHaveLength(2);
  });

  it('knows when the crocheter switched the list off', () => {
    expect(shopReady({ ...SHOP, listed: false })).toMatchObject({ all: true, listed: false });
  });
});
