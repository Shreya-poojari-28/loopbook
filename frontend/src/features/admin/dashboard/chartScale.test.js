import { describe, expect, it } from 'vitest';
import { niceTicks, plural, weekLabel } from './chartScale.js';

describe('niceTicks', () => {
  it('rounds the top up to a clean step', () => {
    expect(niceTicks(9)).toEqual([0, 5, 10]);
    expect(niceTicks(7)).toEqual([0, 2, 4, 6, 8]);
    expect(niceTicks(37)).toEqual([0, 10, 20, 30, 40]);
    expect(niceTicks(1)).toEqual([0, 0.5, 1]);
  });
  it('still draws an axis with no requests', () => {
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});

describe('weekLabel and plural', () => {
  it('formats the Monday and counts', () => {
    expect(weekLabel('2026-12-21')).toBe('21 Dec');
    expect(plural(1, 'request')).toBe('1 request');
    expect(plural(1200, 'view')).toBe('1,200 views');
  });
});
