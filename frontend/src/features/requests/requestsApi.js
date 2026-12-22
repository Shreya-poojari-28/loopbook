import { api } from '@/app/api.js';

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

export const { useSendRequestMutation, useGetTrackingQuery } = requestsApi;
