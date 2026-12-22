import { describe, expect, it } from 'vitest';
import { adminFiltersToSearch, readAdminFilters, toAdminApiParams } from './adminDesignFilters.js';

const read = (qs) => readAdminFilters(new URLSearchParams(qs));

describe('admin design filters', () => {
  it('reads valid filters and ignores the rest', () => {
    expect(read('q=+bear+&status=hidden&source=original&page=3')).toEqual({
      q: 'bear',
      status: 'hidden',
      source: 'original',
      page: 3,
    });
    expect(read('status=gone&source=x&page=-1')).toEqual({
      q: '',
      status: '',
      source: '',
      page: 1,
    });
  });

  it('round-trips through the URL and leaves page 1 out', () => {
    const f = { q: 'bee', status: 'review', source: '', page: 1 };
    expect(adminFiltersToSearch(f)).toBe('?q=bee&status=review');
    expect(read(adminFiltersToSearch({ ...f, page: 2 }))).toEqual({ ...f, page: 2 });
    expect(adminFiltersToSearch({ q: '', status: '', source: '', page: 1 })).toBe('');
  });

  it('asks the API for 20 a page', () => {
    expect(toAdminApiParams(read('page=2'))).toMatchObject({ page: 2, limit: 20 });
    expect(toAdminApiParams(read(''))).toMatchObject({ page: undefined, limit: 20 });
  });
});
