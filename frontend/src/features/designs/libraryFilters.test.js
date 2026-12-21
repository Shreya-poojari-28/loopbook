import { describe, expect, it } from 'vitest';
import { filtersToSearch, pageList, readFilters, toApiParams } from './libraryFilters.js';

const read = (qs) => readFilters(new URLSearchParams(qs));

describe('library filters in the URL', () => {
  it('reads valid values and drops the rest', () => {
    expect(
      read('q=+bee+&category=amigurumi&difficulty=easy,expert,beginner&sort=title&page=3'),
    ).toEqual({
      q: 'bee',
      category: 'amigurumi',
      difficulty: ['easy', 'beginner'],
      sort: 'title',
      page: 3,
    });
    expect(read('sort=cheapest&page=-2')).toMatchObject({ sort: '', page: 1 });
    expect(read('page=abc')).toMatchObject({ page: 1 });
  });

  it('writes a tidy query string and round-trips', () => {
    const f = { q: 'tote', category: '', difficulty: ['easy'], sort: '', page: 1 };
    expect(filtersToSearch(f)).toBe('?q=tote&difficulty=easy');
    expect(read(filtersToSearch({ ...f, page: 2 }).slice(1))).toEqual({ ...f, page: 2 });
    expect(filtersToSearch({ q: '', category: '', difficulty: [], sort: '', page: 1 })).toBe('');
  });

  it('turns filters into API params', () => {
    expect(toApiParams(read('difficulty=easy,beginner&page=2'))).toEqual({
      q: undefined,
      category: undefined,
      difficulty: 'easy,beginner',
      sort: undefined,
      page: 2,
      limit: 12,
    });
  });

  it('lists pages with gaps', () => {
    expect(pageList(1, 1)).toEqual([1]);
    expect(pageList(1, 4)).toEqual([1, 2, null, 4]);
    expect(pageList(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(pageList(10, 10)).toEqual([1, null, 9, 10]);
  });
});
