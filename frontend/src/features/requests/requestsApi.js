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
  }),
});

export const { useSendRequestMutation } = requestsApi;
