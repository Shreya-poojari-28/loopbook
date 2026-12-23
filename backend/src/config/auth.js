const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** Access token lifetime. The frontend refreshes when it expires. */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

/** Refresh session lifetime with "Keep me signed in" ticked. */
export const REFRESH_TTL_REMEMBER_MS = 30 * DAY;
/** Without it: the cookie lasts until the browser closes, and the session at most 1 day. */
export const REFRESH_TTL_SESSION_MS = 1 * DAY;

/**
 * Admin sessions: never "remembered", and end 8 hours after sign-in however often
 * they are refreshed. Then the admin signs in again with password + code.
 */
export const ADMIN_SESSION_TTL_MS = 8 * 60 * MINUTE;

/** Authenticator codes from one 30-second step either side are accepted (clock drift). */
export const TOTP_TOLERANCE_SECONDS = 30;

/**
 * After a refresh token is rotated, the old one still gets a new access token
 * (but no new cookie) for this long, so two tabs refreshing at once don't sign
 * the user out. Used again after this, it is treated as stolen.
 */
export const REFRESH_REUSE_GRACE_MS = 30 * 1000;

/** Password reset links work once, for this long. */
export const RESET_TOKEN_TTL_MS = 30 * MINUTE;
/** Working reset links one account can have at a time. */
export const RESET_LINKS_PER_ACCOUNT = 3;

export const JWT_ISSUER = 'loopbook-api';
export const JWT_AUDIENCE = 'loopbook-web';

/** Name of the httpOnly cookie that holds the refresh token. */
export const REFRESH_COOKIE = 'refreshToken';

/**
 * Options for the refresh cookie. The frontend (Netlify) and API (Render) are on
 * different sites, so the cookie must be SameSite=None and Secure.
 * Scoped to /api/v1/auth so it is only sent to refresh and logout.
 * clearCookie needs the same path / sameSite / secure to remove it.
 */
export const refreshCookieOptions = Object.freeze({
  httpOnly: true,
  secure: true,
  sameSite: 'none',
  path: '/api/v1/auth',
});
