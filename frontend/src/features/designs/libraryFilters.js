import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router';

export const DIFFICULTIES = ['beginner', 'easy', 'intermediate', 'advanced'];
export const SORTS = [
  { value: '', label: 'Best match' },
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most requested' },
  { value: 'title', label: 'A to Z' },
];
export const PAGE_SIZE = 12;

/** Reads the library filters from the page address, ignoring anything invalid. */
export function readFilters(params) {
  const page = Number.parseInt(params.get('page') ?? '1', 10);
  const sort = params.get('sort') ?? '';
  return {
    q: (params.get('q') ?? '').trim().slice(0, 100),
    category: params.get('category') ?? '',
    difficulty: (params.get('difficulty') ?? '').split(',').filter((d) => DIFFICULTIES.includes(d)),
    sort: SORTS.some((s) => s.value === sort) ? sort : '',
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  };
}

/** The filters as API query params. */
export function toApiParams(f) {
  return {
    q: f.q || undefined,
    category: f.category || undefined,
    difficulty: f.difficulty.length ? f.difficulty.join(',') : undefined,
    // "Best match" without a search means newest; let the API decide.
    sort: f.sort || undefined,
    page: f.page > 1 ? f.page : undefined,
    limit: PAGE_SIZE,
  };
}

/** Filters as a query string for links (page 1 and empty values left out). */
export function filtersToSearch(f) {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.category) p.set('category', f.category);
  if (f.difficulty?.length) p.set('difficulty', f.difficulty.join(','));
  if (f.sort) p.set('sort', f.sort);
  if (f.page > 1) p.set('page', String(f.page));
  const s = p.toString();
  return s ? `?${s}` : '';
}

/**
 * Library filters kept in the URL, so they survive reloads, back/forward and shared links.
 * Changing a filter goes back to page 1. `changes` is an object or a function of the
 * current filters; it starts from the newest address, so quick clicks don't undo each other.
 */
export function useLibraryFilters() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);
  const latest = useRef(params);
  useEffect(() => {
    latest.current = params;
  }, [params]);

  const update = useCallback(
    (changes, { replace = false } = {}) => {
      const current = readFilters(latest.current);
      const patch = typeof changes === 'function' ? changes(current) : changes;
      const next = new URLSearchParams(filtersToSearch({ ...current, page: 1, ...patch }));
      latest.current = next;
      setParams(next, { replace });
    },
    [setParams],
  );

  return { filters, update };
}
/** Page numbers to show: first, last, and two either side of the current one. */
export function pageList(current, total) {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push(null);
    out.push(p);
  });
  return out;
}
