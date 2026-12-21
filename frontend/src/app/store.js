import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import authReducer, { credentialsReceived, signedOut } from '@/features/auth/authSlice.js';
import { savePreference } from '@/theme/theme.js';
import { api } from './api.js';
import { rememberAdminSessionEnd, rememberSessionHint } from './session.js';
import uiReducer, { themePreferenceChanged } from './uiSlice.js';

const rootReducer = combineReducers({
  auth: authReducer,
  ui: uiReducer,
  [api.reducerPath]: api.reducer,
});

function sideEffects() {
  const listener = createListenerMiddleware();
  listener.startListening({
    actionCreator: credentialsReceived,
    effect: (_action, { getState }) => {
      rememberSessionHint(true);
      rememberAdminSessionEnd(getState().auth.sessionExpiresAt);
    },
  });
  listener.startListening({
    actionCreator: signedOut,
    effect: () => {
      rememberSessionHint(false);
      rememberAdminSessionEnd(null);
    },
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
