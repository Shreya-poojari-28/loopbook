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
  // Admin sessions end at a fixed time (ISO string); null for other accounts.
  sessionExpiresAt: null,
  // Development only: a fake signed-in user from the "Preview as" switch (no token).
  preview: false,
  // Started without a connection: the last crocheter on this device, without a token, so
  // saved make kits open (see app/offline.js). Signing in again clears it.
  offline: false,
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
      state.offline = false;
      // Admin sign-in sends the end time; refreshes don't, so keep the one we have.
      if (payload.sessionExpiresAt) state.sessionExpiresAt = payload.sessionExpiresAt;
      if (payload.user?.role !== 'admin') state.sessionExpiresAt = null;
    },
    userUpdated(state, { payload }) {
      if (state.user) state.user = { ...state.user, ...payload };
    },
    /** Saved or removed a design: `user.favourites` holds the ids of every saved one. */
    favouriteChanged(state, { payload: { designId, saved } }) {
      if (!state.user) return;
      const others = (state.user.favourites ?? []).filter((id) => id !== designId);
      state.user.favourites = saved ? [...others, designId] : others;
    },
    signedOut() {
      return { ...initialState, status: 'signedOut' };
    },
    offlineSessionResumed(state, { payload }) {
      return { ...initialState, status: 'signedIn', user: payload, offline: true };
    },
    previewStarted(state, { payload }) {
      if (!import.meta.env.DEV) return;
      return { ...initialState, status: 'signedIn', user: payload, preview: true };
    },
  },
});

export const {
  credentialsReceived,
  userUpdated,
  favouriteChanged,
  signedOut,
  offlineSessionResumed,
  previewStarted,
} = authSlice.actions;
export default authSlice.reducer;

export const selectAuth = (state) => state.auth;
export const selectUser = (state) => state.auth.user;
export const selectIsFavourite = (state, designId) =>
  state.auth.user?.favourites?.includes(designId) ?? false;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectAuthStatus = (state) => state.auth.status;
export const selectIsOffline = (state) => state.auth.offline;
export const selectSessionExpiresAt = (state) => state.auth.sessionExpiresAt;
