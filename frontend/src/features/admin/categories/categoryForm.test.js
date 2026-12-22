import { describe, expect, it } from 'vitest';
import { categorySchema, toCreateBody, toUpdateBody } from './categoryForm.js';

const bags = { id: 'c2', name: 'Bags', slug: 'bags', order: 2 };

describe('category form', () => {
  it('checks slug and order like the API', () => {
    const ok = (v) => categorySchema.safeParse({ name: 'X', slug: '', order: '', ...v }).success;
    expect(ok({})).toBe(true);
    expect(ok({ slug: 'home-decor', order: '12' })).toBe(true);
    expect(ok({ slug: 'home--decor' })).toBe(false);
    expect(ok({ order: '1.5' })).toBe(false);
    expect(ok({ order: '10001' })).toBe(false);
    expect(ok({ name: '  ' })).toBe(false);
  });

  it('leaves blank slug and order out of a new category', () => {
    expect(toCreateBody({ name: 'Hats', slug: '', order: '' })).toEqual({ name: 'Hats' });
    expect(toCreateBody({ name: 'Hats', slug: 'caps', order: '3' })).toEqual({
      name: 'Hats',
      slug: 'caps',
      order: 3,
    });
  });

  it('sends only changed fields, or null when nothing changed', () => {
    expect(toUpdateBody({ name: 'Bags', slug: 'bags', order: '2' }, bags)).toBeNull();
    expect(toUpdateBody({ name: 'Totes', slug: 'bags', order: '' }, bags)).toEqual({
      name: 'Totes',
      order: 0,
    });
    // A blank slug keeps the current one.
    expect(toUpdateBody({ name: 'Bags', slug: '', order: '2' }, bags)).toBeNull();
  });
});
