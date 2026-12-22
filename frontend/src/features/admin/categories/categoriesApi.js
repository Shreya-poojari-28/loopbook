import { api } from '@/app/api.js';

// Category names show in the designs table and library, so those refresh too.
const changed = [
  { type: 'Category', id: 'LIST' },
  { type: 'Design', id: 'LIST' },
];

/** Admin category changes. The list itself is designsApi's listCategories (public). */
export const categoriesApi = api.injectEndpoints({
  endpoints: (build) => ({
    createCategory: build.mutation({
      query: (body) => ({ url: '/categories', method: 'POST', body }),
      invalidatesTags: [{ type: 'Category', id: 'LIST' }],
    }),
    updateCategory: build.mutation({
      query: ({ id, body }) => ({
        url: `/categories/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: changed,
    }),
    /** 409 CATEGORY_IN_USE while any design uses it. */
    deleteCategory: build.mutation({
      query: ({ id }) => ({ url: `/categories/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: changed,
    }),
  }),
});

export const { useCreateCategoryMutation, useUpdateCategoryMutation, useDeleteCategoryMutation } =
  categoriesApi;
