import { api } from '@/app/api.js';

export const statsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Counts, top designs and requests per week (oldest first, Monday weeks, India time). */
    getAdminStats: build.query({
      query: ({ weeks = 12 } = {}) => ({ url: '/admin/stats', params: { weeks } }),
      providesTags: [
        { type: 'Review', id: 'LIST' },
        { type: 'Design', id: 'LIST' },
      ],
    }),
  }),
});

export const { useGetAdminStatsQuery } = statsApi;
