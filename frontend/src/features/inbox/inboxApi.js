import { api } from '@/app/api.js';

const LIST = { type: 'Request', id: 'LIST' };

/** The signed-in crocheter's requests (their inbox). */
export const inboxApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * GET /requests/inbox?status=new|active|done. Items carry the customer's contact,
     * allowedNext and the timeline; `page.counts` has a count per tab for the tab labels.
     */
    listInbox: build.query({
      query: ({ tab, page }) => ({
        url: '/requests/inbox',
        params: { status: tab, ...(page > 1 ? { page } : {}), limit: 20 },
      }),
      // Anything but a list (an unexpected answer) counts as no requests.
      transformResponse: (items, meta) => ({
        items: Array.isArray(items) ? items : [],
        page: meta?.page ?? null,
      }),
      providesTags: (result) => [
        LIST,
        ...(Array.isArray(result?.items) ? result.items : []).map((r) => ({
          type: 'Request',
          id: r.id,
        })),
      ],
    }),
    /** GET /requests/:id: one of the crocheter's requests, shaped like an inbox item. */
    getInboxRequest: build.query({
      query: (id) => `/requests/${encodeURIComponent(id)}`,
      providesTags: (result, error, id) => [{ type: 'Request', id }],
    }),
    /**
     * PATCH /requests/:id/status { status, note?, price?, agreedDate? }. Price and date only
     * when accepting a custom request. Returns the updated request.
     */
    changeRequestStatus: build.mutation({
      query: ({ id, body }) => ({
        url: `/requests/${encodeURIComponent(id)}/status`,
        method: 'PATCH',
        body,
      }),
      // Counts per tab change too, so the whole list refreshes.
      invalidatesTags: (result, error) => (error?.status === 409 || !error ? [LIST] : []),
    }),
  }),
});

export const { useListInboxQuery, useGetInboxRequestQuery, useChangeRequestStatusMutation } =
  inboxApi;
