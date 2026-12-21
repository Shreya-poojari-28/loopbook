import { credentialsReceived, signedOut } from '@/features/auth/authSlice.js';
import { API_URL } from '@/utils/env.js';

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
        dispatch(credentialsReceived(body.data));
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

/** On start-up: sign back in from the refresh cookie, or settle on signed out. */
export async function restoreSession(dispatch) {
  if (!hasSessionHint()) {
    dispatch(signedOut());
    return 'signedOut';
  }
  const result = await refreshSession(dispatch);
  if (result === 'offline') dispatch(signedOut());
  return result;
}
