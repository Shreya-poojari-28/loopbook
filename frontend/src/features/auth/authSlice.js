import { createSlice } from '@reduxjs/toolkit';

/*
 * Who is signed in. The access token lives only in memory (never localStorage);
 * the refresh token is an httpOnly cookie the browser sends to /auth/refresh.
 * status: 'loading' while the saved session is being restored on start-up.
 */
const initialState = {
  status: 'loading',
  user: null,
  accessToken: null,
  // Development only: a fake signed-in user from the "Preview as" switch (no token).
  preview: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    credentialsReceived(state, { payload }) {
      state.status = 'signedIn';
      state.user = payload.user;
      state.accessToken = payload.accessToken;
      state.preview = false;
    },
    userUpdated(state, { payload }) {
      if (state.user) state.user = { ...state.user, ...payload };
    },
    signedOut() {
      return { ...initialState, status: 'signedOut' };
    },
    previewStarted(state, { payload }) {
      if (!import.meta.env.DEV) return;
      return { status: 'signedIn', user: payload, accessToken: null, preview: true };
    },
  },
});

export const { credentialsReceived, userUpdated, signedOut, previewStarted } = authSlice.actions;
export default authSlice.reducer;

export const selectAuth = (state) => state.auth;
export const selectUser = (state) => state.auth.user;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectAuthStatus = (state) => state.auth.status;
