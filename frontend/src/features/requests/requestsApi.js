import { api } from '@/app/api.js';

const MINE = { type: 'Request', id: 'MINE' };

export const requestsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * POST /shops/:handle/requests (no login). Returns the confirmation: number,
     * trackingCode, trackingPath, contact links and so on. Sending the same request again
     * within a short time returns the first one instead of a copy.
     */
    sendRequest: build.mutation({
      query: ({ handle, body }) => ({
        url: `/shops/${encodeURIComponent(handle)}/requests`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, error) => (error ? [] : [MINE]),
    }),
    /**
     * POST /shops/:handle/custom-requests (no login), multipart with up to 3 photos.
     * Returns the same confirmation as sendRequest.
     */
    sendCustomRequest: build.mutation({
      query: ({ handle, formData }) => ({
        url: `/shops/${encodeURIComponent(handle)}/custom-requests`,
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: (_result, error) => (error ? [] : [MINE]),
    }),
    /**
     * GET /requests/mine: requests this account sent, newest first, as
     * `{ items, page: { page, limit, total, pages } }`.
     */
    listMyRequests: build.query({
      query: ({ page }) => ({ url: '/requests/mine', params: { page, limit: 20 } }),
      transformResponse: (items, meta) => ({ items, page: meta?.page ?? null }),
      providesTags: [MINE],
    }),
    /**
     * GET /track/:code (no login; the code is the key). Status steps, timeline, the shop's
     * contact links with a prefilled message, and the payment note once accepted.
     */
    getTracking: build.query({
      query: (code) => `/track/${encodeURIComponent(code)}`,
      providesTags: (result) => (result ? [{ type: 'Request', id: result.trackingCode }] : []),
    }),
  }),
});

export const {
  useSendRequestMutation,
  useSendCustomRequestMutation,
  useListMyRequestsQuery,
  useGetTrackingQuery,
} = requestsApi;
