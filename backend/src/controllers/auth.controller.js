import {
  ACCESS_TOKEN_TTL_SECONDS,
  ADMIN_SESSION_TTL_MS,
  REFRESH_COOKIE,
  refreshCookieOptions,
} from '../config/auth.js';
import { loginAdmin, loginUser, registerUser } from '../services/auth.service.js';
import {
  assertResetAvailable,
  resetPassword as setNewPassword,
  sendResetLink,
} from '../services/passwordReset.service.js';
import { createSession, endSession, rotateSession } from '../services/token.service.js';
import { created, ok } from '../utils/respond.js';

/**
 * Puts the refresh token in its httpOnly cookie.
 * "Keep me signed in": the cookie lasts as long as the session.
 * Otherwise no maxAge, so the browser drops it when it closes.
 */
function setRefreshCookie(res, { refreshToken, refreshExpiresAt, remember }) {
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...refreshCookieOptions,
    ...(remember ? { expires: refreshExpiresAt } : {}),
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
}

const authPayload = (user, accessToken) => ({
  user,
  accessToken,
  expiresIn: ACCESS_TOKEN_TTL_SECONDS,
});

/** POST /api/v1/auth/register: creates the account and signs it in. */
export async function register(req, res) {
  const { remember, ...fields } = req.body;
  const user = await registerUser(fields);
  const session = await createSession(user, { remember, userAgent: req.get('user-agent') });
  setRefreshCookie(res, session);
  created(res, authPayload(user, session.accessToken));
}

/** POST /api/v1/auth/login */
export async function login(req, res) {
  const { remember, ...credentials } = req.body;
  const user = await loginUser(credentials);
  const session = await createSession(user, { remember, userAgent: req.get('user-agent') });
  setRefreshCookie(res, session);
  ok(res, authPayload(user, session.accessToken));
}

/**
 * POST /api/v1/auth/admin/login: password + authenticator code.
 * The session is never remembered and ends 8 hours after sign-in, refresh or not.
 */
export async function adminLogin(req, res) {
  const user = await loginAdmin(req.body);
  const session = await createSession(user, {
    remember: false,
    fixedExpiry: true,
    expiresAt: new Date(Date.now() + ADMIN_SESSION_TTL_MS),
    userAgent: req.get('user-agent'),
  });
  setRefreshCookie(res, session);
  ok(res, {
    ...authPayload(user, session.accessToken),
    sessionExpiresAt: session.refreshExpiresAt,
  });
}

/** POST /api/v1/auth/refresh: new access token (and a rotated refresh cookie). */
export async function refresh(req, res) {
  try {
    const result = await rotateSession(req.cookies?.[REFRESH_COOKIE], {
      userAgent: req.get('user-agent'),
    });
    // refreshToken is null when another tab already rotated it; that tab set the new cookie.
    if (result.refreshToken) setRefreshCookie(res, result);
    ok(res, authPayload(result.user, result.accessToken));
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
}

/** POST /api/v1/auth/logout: ends this browser's session. Safe to call when signed out. */
export async function logout(req, res) {
  await endSession(req.cookies?.[REFRESH_COOKIE]);
  clearRefreshCookie(res);
  res.status(204).end();
}

/**
 * POST /api/v1/auth/forgot-password. The same answer for every email, sent before the account
 * is looked up, so neither the text nor the timing shows who has an account.
 */
export function forgotPassword(req, res) {
  assertResetAvailable();
  ok(res, { message: 'If that email has an account, a reset link is on its way.' });
  sendResetLink(req.body.email).catch((err) =>
    console.error(`[auth] could not send a reset email: ${err.message}`),
  );
}

/** POST /api/v1/auth/reset-password: sets the password. The person then signs in with it. */
export async function resetPassword(req, res) {
  await setNewPassword(req.body);
  clearRefreshCookie(res);
  ok(res, { message: 'Password changed. Sign in with the new one.' });
}

/** GET /api/v1/auth/me */
export function me(req, res) {
  ok(res, { user: req.user });
}
