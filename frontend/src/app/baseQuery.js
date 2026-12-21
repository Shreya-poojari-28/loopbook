import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_URL } from '@/utils/env.js';
import { toApiError } from './apiError.js';
import { refreshSession } from './session.js';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.accessToken;
    if (token && !headers.has('authorization')) headers.set('authorization', `Bearer ${token}`);
    return headers;
  },
});

const isExpiredToken = (result) =>
  result.error?.status === 401 && result.error.data?.error?.code === 'TOKEN_EXPIRED';

/**
 * Every API call goes through here:
 * - adds `Authorization: Bearer <access token>`
 * - on 401 TOKEN_EXPIRED, refreshes once (shared by parallel requests) and retries once;
 *   if the refresh fails the user is signed out and the guards send them to /login
 * - unwraps `{ success, data, meta }`: `data` becomes the result and pagination `meta`
 *   is available to transformResponse as `meta.page`
 * - errors become `{ status, code, message, fields? }` (see apiError.js)
 */
export async function baseQueryWithReauth(args, api, extraOptions) {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (isExpiredToken(result) && !api.getState().auth.preview) {
    const refreshed = await refreshSession(api.dispatch);
    if (refreshed === 'ok') result = await rawBaseQuery(args, api, extraOptions);
  }

  if (result.error) return { error: toApiError(result.error), meta: result.meta };

  const body = result.data;
  if (body && typeof body === 'object' && 'success' in body) {
    return { data: body.data ?? null, meta: { ...result.meta, page: body.meta } };
  }
  return { data: body ?? null, meta: result.meta };
}
