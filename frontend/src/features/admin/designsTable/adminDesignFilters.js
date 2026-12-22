import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

export const PAGE_SIZE = 20;

/** Status chips. "review" = originals waiting in the review queue. */
export const STATUSES = [
  { value: '', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'review', label: 'In review' },
];

export const SOURCES = [
  { value: '', label: 'Library and originals' },
  { value: 'library', label: 'Library only' },
  { value: 'original', label: 'Originals only' },
];

const oneOf = (list, value) => (list.some((x) => x.value === value) ? value : '');

/** The table filters from the page address, ignoring anything invalid. */
export function readAdminFilters(params) {
  const page = Number.parseInt(params.get('page') ?? '1', 10);
  return {
    q: (params.get('q') ?? '').trim().slice(0, 100),
    status: oneOf(STATUSES, params.get('status') ?? ''),
    source: oneOf(SOURCES, params.get('source') ?? ''),
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  };
}

/** Filters as a query string (page 1 and empty values left out). */
export function adminFiltersToSearch(f) {
  const p = new URLSearchParams();
  for (const key of ['q', 'status', 'source']) if (f[key]) p.set(key, f[key]);
  if (f.page > 1) p.set('page', String(f.page));
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const toAdminApiParams = (f) => ({
  ...f,
  page: f.page > 1 ? f.page : undefined,
  limit: PAGE_SIZE,
});

/** Filters kept in the URL. Changing a filter goes back to page 1. */
export function useAdminDesignFilters() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readAdminFilters(params), [params]);
  const update = useCallback(
    (changes) =>
      setParams((current) => {
        const next = { ...readAdminFilters(current), page: 1, ...changes };
        return new URLSearchParams(adminFiltersToSearch(next));
      }),
    [setParams],
  );
  return { filters, update };
}
