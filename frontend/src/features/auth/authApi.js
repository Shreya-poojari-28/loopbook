import { api } from '@/app/api.js';
import { credentialsReceived, signedOut } from './authSlice.js';

async function storeCredentials(_arg, { dispatch, queryFulfilled }) {
  try {
    const { data } = await queryFulfilled;
    dispatch(credentialsReceived(data));
  } catch {
    // the form shows the error
  }
}

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** { email, password, remember } */
    login: build.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      onQueryStarted: storeCredentials,
    }),
    /** { name, email, password, role: 'customer' | 'crocheter', remember } */
    register: build.mutation({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
      onQueryStarted: storeCredentials,
    }),
    /** { email, password, code } */
    adminLogin: build.mutation({
      query: (body) => ({ url: '/auth/admin/login', method: 'POST', body }),
      onQueryStarted: storeCredentials,
    }),
    /** { email }. The same answer whether or not the email has an account. */
    forgotPassword: build.mutation({
      query: (body) => ({ url: '/auth/forgot-password', method: 'POST', body }),
    }),
    /** { token, password }. The API ends every session, so this browser is signed out too. */
    resetPassword: build.mutation({
      query: (body) => ({ url: '/auth/reset-password', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(signedOut());
          dispatch(api.util.resetApiState());
        } catch {
          // the form shows the error
        }
      },
    }),
    logout: build.mutation({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch {
          // The server may be unreachable; signing out here is what matters.
        } finally {
          // Signed out here even if the request failed; cached data of the account goes too.
          dispatch(signedOut());
          dispatch(api.util.resetApiState());
        }
      },
    }),
    me: build.query({
      query: () => '/auth/me',
      transformResponse: (data) => data.user,
      providesTags: ['Me'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useAdminLoginMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useLogoutMutation,
  useMeQuery,
} = authApi;
