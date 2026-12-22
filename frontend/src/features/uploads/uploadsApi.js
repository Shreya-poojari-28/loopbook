import { api } from '@/app/api.js';

export const uploadsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** One signed Cloudinary upload (admins and crocheters). */
    getUploadSignature: build.mutation({
      query: () => ({ url: '/uploads/signature', method: 'POST' }),
    }),
  }),
});

export const { useGetUploadSignatureMutation } = uploadsApi;
