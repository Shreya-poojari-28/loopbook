import { USERS } from './data.js';

/**
 * Opens the app already signed in as `role`: the app restores the session on start-up.
 * Add the returned route to the fake API: `{ ...(await signedIn(page, 'admin')), … }`.
 */
export async function signedIn(page, role) {
  await page.addInitScript(() => localStorage.setItem('loopbook:has-session', '1'));
  return { 'POST /auth/refresh': () => ({ user: USERS[role], accessToken: 't' }) };
}
