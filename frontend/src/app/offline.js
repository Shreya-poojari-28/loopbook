/*
 * Offline make kits (FE-32). The service worker (public/sw.js) saves each make kit a user
 * opens. To open them without a connection, the app also remembers who was signed in
 * (id, name and role only, never a token) so a start-up without the server can show the
 * account's pages; anything that needs the API still fails until the connection is back.
 * Signing out, or another account signing in, deletes both.
 */
import { refreshSession } from './session.js';

const USER_KEY = 'loopbook:offline-user';
export const KIT_CACHE = 'loopbook-kits';
// Make kits are for crocheters (admins never get an offline session: the admin area is
// useless without the API, and its name shouldn't stay on a shared device).
const ROLES = ['crocheter'];

export function rememberOfflineUser(user) {
  if (!user?.id) return;
  if (!ROLES.includes(user.role)) {
    forgetOfflineData();
    return;
  }
  const saved = savedOfflineUser();
  // Another account on this device: the previous one's saved kits go.
  if (saved && saved.id !== user.id) forgetOfflineData();
  try {
    const { id, name, role } = user;
    localStorage.setItem(USER_KEY, JSON.stringify({ id, name, role }));
  } catch {
    // storage blocked: kits just won't open signed in offline
  }
}

export function savedOfflineUser() {
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY) ?? 'null');
    return user?.id && ROLES.includes(user.role) ? user : null;
  } catch {
    return null;
  }
}

export function forgetOfflineData() {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    // nothing saved
  }
  if (typeof caches !== 'undefined') caches.delete(KIT_CACHE).catch(() => {});
}

/**
 * Back online after an offline start: sign in properly again. An offline session has no
 * token, so this is what makes the account's other pages work again.
 */
export function reconnect(store) {
  if (store.getState().auth.offline) return refreshSession(store.dispatch);
  return Promise.resolve('ok');
}

export function watchConnection(store) {
  if (typeof window === 'undefined') return () => {};
  const onOnline = () => reconnect(store);
  window.addEventListener('online', onOnline);
  return () => window.removeEventListener('online', onOnline);
}

/** Production only: the dev server's files change all the time and mustn't be cached. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // no offline support in this browser session; the app works as before
    });
  });
}
