import {
  credentialsReceived,
  offlineSessionResumed,
  signedOut,
} from '@/features/auth/authSlice.js';
import { API_URL } from '@/utils/env.js';
import { savedOfflineUser } from './offline.js';
import { getRetryDelays, pause, trackSlow } from './serverWake.js';

/*
 * Refreshing the access token with the httpOnly refresh cookie.
 * Only one refresh runs at a time: requests that fail together wait for the same one,
 * so the cookie is rotated once instead of racing.
 */
let inFlight = null;

/** Resolves to 'ok', 'signedOut' (no valid session) or 'offline' (couldn't reach the API). */
export function refreshSession(dispatch) {
  inFlight ??= (async () => {
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.success) {
        const sessionExpiresAt = body.data.user?.role === 'admin' ? savedAdminSessionEnd() : null;
        dispatch(credentialsReceived({ ...body.data, sessionExpiresAt }));
        return 'ok';
      }
      dispatch(signedOut());
      return 'signedOut';
    } catch {
      return 'offline';
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/*
 * "Has this browser signed in before?" Saved after sign-in and removed on sign-out, so
 * visitors who never signed in don't send a refresh request (or wake the API) on every visit.
 * It holds no token, only '1'.
 */
const SESSION_HINT_KEY = 'loopbook:has-session';

export function rememberSessionHint(on) {
  try {
    if (on) localStorage.setItem(SESSION_HINT_KEY, '1');
    else localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    // storage blocked: the session is still restored, just not skipped for new visitors
  }
}

function hasSessionHint() {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return true;
  }
}

/**
 * On start-up: sign back in from the refresh cookie, or settle on signed out. While the
 * server wakes up the refresh can't reach it, so it's tried again for about a minute
 * (the request never reached the server, so the cookie wasn't used).
 */
export async function restoreSession(dispatch) {
  if (!hasSessionHint()) {
    dispatch(signedOut());
    return 'signedOut';
  }
  const result = await trackSlow(async () => {
    let r = await refreshSession(dispatch);
    for (const delay of getRetryDelays()) {
      if (r !== 'offline' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        break;
      }
      await pause(delay);
      r = await refreshSession(dispatch);
    }
    return r;
  });
  if (result === 'offline') {
    // Without the server: the last crocheter on this device, so saved make kits open.
    const user = savedOfflineUser();
    dispatch(user ? offlineSessionResumed(user) : signedOut());
  }
  return result;
}

/*
 * The admin session's end time survives a reload in this tab (refresh responses don't
 * include it). It's only a display hint: the server enforces the 8 hours.
 */
const ADMIN_END_KEY = 'loopbook:admin-session-ends';

export function rememberAdminSessionEnd(iso) {
  try {
    if (iso) sessionStorage.setItem(ADMIN_END_KEY, iso);
    else sessionStorage.removeItem(ADMIN_END_KEY);
  } catch {
    // only affects the "signed in until" note
  }
}

export function savedAdminSessionEnd() {
  try {
    const iso = sessionStorage.getItem(ADMIN_END_KEY);
    return iso && Date.parse(iso) > Date.now() ? iso : null;
  } catch {
    return null;
  }
}
