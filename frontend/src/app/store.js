import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import authReducer, { credentialsReceived, signedOut } from '@/features/auth/authSlice.js';
import trackerReducer, { saveTracker } from '@/features/kit/trackerSlice.js';
import { savePreference } from '@/theme/theme.js';
import { api } from './api.js';
import { forgetOfflineData, rememberOfflineUser } from './offline.js';
import { rememberAdminSessionEnd, rememberSessionHint } from './session.js';
import uiReducer, { themePreferenceChanged } from './uiSlice.js';

const rootReducer = combineReducers({
  auth: authReducer,
  ui: uiReducer,
  tracker: trackerReducer,
  [api.reducerPath]: api.reducer,
});

function sideEffects() {
  const listener = createListenerMiddleware();
  listener.startListening({
    actionCreator: credentialsReceived,
    effect: (_action, { getState }) => {
      rememberSessionHint(true);
      rememberAdminSessionEnd(getState().auth.sessionExpiresAt);
      rememberOfflineUser(getState().auth.user);
    },
  });
  listener.startListening({
    actionCreator: signedOut,
    effect: () => {
      rememberSessionHint(false);
      rememberAdminSessionEnd(null);
      // Saved make kits belong to the account: they go with it (shared devices).
      forgetOfflineData();
    },
  });
  // Ticked rows survive reloads and going offline.
  listener.startListening({
    predicate: (action) => action.type.startsWith('tracker/'),
    effect: (_action, { getState }) => saveTracker(getState().tracker.byKey),
  });
  listener.startListening({
    actionCreator: themePreferenceChanged,
    effect: ({ payload }) => savePreference(payload),
  });
  return listener.middleware;
}

/** A fresh store (the app makes one; tests make their own). */
export function makeStore(preloadedState) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().prepend(sideEffects()).concat(api.middleware),
  });
}
