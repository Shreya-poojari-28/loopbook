import { api } from '@/app/api.js';

/** Admin design endpoints: load one for the editor, create and update library designs. */
export const adminDesignsApi = api.injectEndpoints({
  endpoints: (build) => ({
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
      invalidatesTags: (result, error, { id }) => [
        { type: 'Design', id: 'LIST' },
        { type: 'Design', id },
      ],
    }),
  }),
});

export const { useGetAdminDesignQuery, useCreateDesignMutation, useUpdateDesignMutation } =
  adminDesignsApi;
