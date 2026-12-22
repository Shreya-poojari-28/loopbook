import { api } from '@/app/api.js';

/** Drop empty values so the cache key and the URL stay tidy. */
function cleanParams(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null),
  );
}

export const designsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Gallery cards: `{ items, page: { page, limit, total, pages, sort } }`. */
    listDesigns: build.query({
      query: (params = {}) => ({ url: '/designs', params: cleanParams(params) }),
      transformResponse: (items, meta) => ({ items, page: meta?.page ?? null }),
      providesTags: (result) => [
        { type: 'Design', id: 'LIST' },
        ...(result?.items ?? []).map((d) => ({ type: 'Design', id: d.id })),
      ],
    }),
    /** Design page: details plus `kit` (what the make kit holds) and `original` (its maker). */
    getDesign: build.query({
      query: (slug) => `/designs/${encodeURIComponent(slug)}`,
      providesTags: (result) => (result ? [{ type: 'Design', id: result.id }] : []),
    }),
    /**
     * Make kit: video (youtubeId + chapters in seconds), full pattern, materials.
     * 403 PATTERN_PRIVATE when the maker keeps it to themselves.
     */
    getMakeKit: build.query({
      query: (slug) => `/designs/${encodeURIComponent(slug)}/kit`,
      providesTags: (result) => (result ? [{ type: 'Design', id: result.id }] : []),
    }),
    listCategories: build.query({
      query: () => '/categories',
      providesTags: [{ type: 'Category', id: 'LIST' }],
      keepUnusedDataFor: 600,
    }),
  }),
});

export const {
  useListDesignsQuery,
  useGetDesignQuery,
  useGetMakeKitQuery,
  useListCategoriesQuery,
} = designsApi;
