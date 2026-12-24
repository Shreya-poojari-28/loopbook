import { describe, expect, it } from 'vitest';
import { hasColour, toggleColour } from './colours.js';

describe('quick colour picks', () => {
  it('adds and removes a colour, keeping what was typed', () => {
    expect(toggleColour('', 'Pink')).toBe('Pink');
    expect(toggleColour('Pink', 'White')).toBe('Pink, White');
    expect(toggleColour('Pink, White', 'Pink')).toBe('White');
    expect(toggleColour('like the photo', 'Red')).toBe('like the photo, Red');
    expect(toggleColour('pink , dark green,', 'Pink')).toBe('dark green');
  });

  it('knows which colours are in the box', () => {
    expect(hasColour('pink, White', 'Pink')).toBe(true);
    expect(hasColour('dusty pink', 'Pink')).toBe(false);
    expect(hasColour('', 'Pink')).toBe(false);
  });
});
