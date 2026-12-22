import { api } from '@/app/api.js';

const listTags = (result) => [
  { type: 'Design', id: 'LIST' },
  ...(result?.items ?? []).map((d) => ({ type: 'Design', id: d.id })),
];
const changed = (result, error, { id }) => [
  { type: 'Design', id: 'LIST' },
  { type: 'Design', id },
];

/**
 * Admin design endpoints: the designs table (every status, originals too), load one for the
 * editor, create and update library designs, delete them, hide or unhide any design.
 */
export const adminDesignsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** `{ items, page: { page, limit, total, pages } }`. Params: q, status, source, page, limit. */
    listAdminDesigns: build.query({
      query: (params = {}) => ({
        url: '/admin/designs',
        params: Object.fromEntries(Object.entries(params).filter(([, v]) => v)),
      }),
      transformResponse: (items, meta) => ({ items, page: meta?.page ?? null }),
      providesTags: listTags,
    }),
    /** Any status, with video and pattern, in the stored shape (video.youtubeId, seconds). */
    getAdminDesign: build.query({
      query: (id) => `/admin/designs/${encodeURIComponent(id)}`,
      providesTags: (result, error, id) => [{ type: 'Design', id }],
    }),
    createDesign: build.mutation({
      query: (body) => ({ url: '/designs', method: 'POST', body }),
      invalidatesTags: [{ type: 'Design', id: 'LIST' }],
    }),
    updateDesign: build.mutation({
      query: ({ id, body }) => ({
        url: `/designs/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      // Also refreshes the public design page and the admin copy.
      invalidatesTags: changed,
    }),
    /** Library designs only; 409 DESIGN_IN_USE while orders or shops use it. */
    deleteDesign: build.mutation({
      query: ({ id }) => ({ url: `/designs/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: changed,
    }),
    /** Any design. Hiding needs a reason (10+ characters); the owner sees it. */
    hideDesign: build.mutation({
      query: ({ id, hidden, reason }) => ({
        url: `/admin/designs/${encodeURIComponent(id)}/hide`,
        method: 'PATCH',
        body: { hidden, ...(reason ? { reason } : {}) },
      }),
      invalidatesTags: changed,
    }),
  }),
});

export const {
  useListAdminDesignsQuery,
  useGetAdminDesignQuery,
  useCreateDesignMutation,
  useUpdateDesignMutation,
  useDeleteDesignMutation,
  useHideDesignMutation,
} = adminDesignsApi;
