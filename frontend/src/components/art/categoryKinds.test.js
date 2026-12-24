import { describe, expect, it } from 'vitest';
import { categoryKind } from './categoryKinds.js';
import { YARN_COLORS } from './yarnColors.js';

describe('category drawings', () => {
  it.each([
    ['keychain', 'keychain'],
    ['amigurumi', 'toy'],
    ['bags', 'bag'],
    ['tops', 'top'],
    ['blankets', 'blanket'],
    ['accessories', 'hat'],
    ['home-decor', 'home'],
    ['baby-blankets', 'blanket'],
  ])('draws %s as a %s', (slug, kind) => {
    expect(categoryKind(slug).kind).toBe(kind);
  });

  it('gives a new category a ball of yarn, always in the same colour', () => {
    const festive = categoryKind('festive');
    expect(festive.kind).toBe('yarn');
    expect(YARN_COLORS).toContain(festive.color);
    expect(categoryKind('festive')).toEqual(festive);
  });
});
