import { describe, expect, it } from 'vitest';
import { embedUrl } from './youtube.js';

describe('embedUrl', () => {
  it('uses youtube-nocookie and only adds start / autoplay when asked', () => {
    expect(embedUrl('dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1',
    );
    expect(embedUrl('dQw4w9WgXcQ', { start: 134.7, autoplay: true })).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&start=134&autoplay=1',
    );
    expect(embedUrl('dQw4w9WgXcQ', { start: 5, end: 14.2 })).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&start=5&end=15',
    );
  });
});
