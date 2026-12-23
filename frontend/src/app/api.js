import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from './baseQuery.js';

/**
 * The one RTK Query API. Features add their endpoints with `api.injectEndpoints`
 * (designsApi, requestsApi, categoriesApi, adminApi, uploadsApi …) and use these tags
 * so lists refetch after a change.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Me',
    'Design',
    'Category',
    'Favourite',
    'Request',
    'Shop',
    'Original',
    'Review',
    'AdminUser',
  ],
  endpoints: () => ({}),
});
