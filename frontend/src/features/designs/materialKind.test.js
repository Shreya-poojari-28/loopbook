import { describe, expect, it } from 'vitest';
import { materialKind } from './materialKind.js';

describe('materialKind', () => {
  it.each([
    ['DK cotton, mustard', 'yarn'],
    ['', 'yarn'],
    ['4 mm hook', 'hook'],
    ['Tapestry needle', 'hook'],
    ['Safety eyes', 'button'],
    ['Wooden Buttons', 'button'],
    ['String', 'yarn'],
  ])('%s → %s', (item, kind) => expect(materialKind(item)).toBe(kind));
});
