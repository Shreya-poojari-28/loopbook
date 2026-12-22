import { api } from '@/app/api.js';

const LIST = { type: 'Review', id: 'LIST' };

/** The admin's review queue for originals shared with the library. */
export const reviewsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** `{ items, page }`. review: pending (oldest first) | approved | rejected (newest first). */
    listReviews: build.query({
      query: ({ review = 'pending', page = 1 } = {}) => ({
        url: '/admin/reviews',
        params: { review, ...(page > 1 ? { page } : {}), limit: 20 },
      }),
      transformResponse: (items, meta) => ({
        items: Array.isArray(items) ? items : [],
        page: meta?.page ?? null,
      }),
      providesTags: [LIST],
    }),
    /** decision: approve | reject (reject needs a reason, 10–500 characters). */
    decideReview: build.mutation({
      query: ({ id, decision, reason }) => ({
        url: `/admin/reviews/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: { decision, ...(reason ? { reason } : {}) },
      }),
      // A 409 means someone else decided first: refresh to show that too.
      invalidatesTags: (result, error, { id }) =>
        !error || error.status === 409
          ? [LIST, { type: 'Design', id: 'LIST' }, { type: 'Design', id }]
          : [],
    }),
  }),
});

export const { useListReviewsQuery, useDecideReviewMutation } = reviewsApi;
