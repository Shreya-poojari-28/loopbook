import { describe, expect, it } from 'vitest';
import { firstName } from './trackingText.js';

describe('firstName', () => {
  it.each([
    ['Meera’s Loops', 'Meera'],
    ["Priya's Loop", 'Priya'],
    ['Asha Rao', 'Asha'],
    ['demo', 'demo'],
    ['The Yarn Corner', 'The Yarn Corner'],
    ['A Stitch in Time', 'A Stitch in Time'],
  ])('%s → %s', (shop, name) => {
    expect(firstName(shop)).toBe(name);
  });
});
