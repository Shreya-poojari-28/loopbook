import { api } from '@/app/api.js';

/** Row progress of one of the crocheter's own requests. */
export const progressApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** `{ completedRows, done, total, percent, sections }` */
    getRequestProgress: build.query({
      query: (id) => `/requests/${encodeURIComponent(id)}/progress`,
      // Always ask again when the kit opens: another device may have ticked rows.
      keepUnusedDataFor: 0,
    }),
    /** Body: `{ add?, remove? }` (taps) or `{ set }` (reset, or catching up after offline). */
    saveRequestProgress: build.mutation({
      query: ({ id, body }) => ({
        url: `/requests/${encodeURIComponent(id)}/progress`,
        method: 'PATCH',
        body,
      }),
    }),
  }),
});

export const { useGetRequestProgressQuery, useSaveRequestProgressMutation } = progressApi;
