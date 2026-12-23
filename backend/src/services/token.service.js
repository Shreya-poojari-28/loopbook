import { randomUUID } from 'node:crypto';

import { errors as joseErrors, jwtVerify, SignJWT } from 'jose';

import {
  ACCESS_TOKEN_TTL_SECONDS,
  JWT_AUDIENCE,
  JWT_ISSUER,
  REFRESH_REUSE_GRACE_MS,
  REFRESH_TTL_REMEMBER_MS,
  REFRESH_TTL_SESSION_MS,
} from '../config/auth.js';
import { getEnv } from '../config/env.js';
import { RefreshSession } from '../models/RefreshSession.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const ALG = 'HS256';
const encoder = new TextEncoder();
const accessKey = () => encoder.encode(getEnv().JWT_ACCESS_SECRET);
const refreshKey = () => encoder.encode(getEnv().JWT_REFRESH_SECRET);

const sessionExpired = () =>
  new ApiError(401, 'SESSION_EXPIRED', 'Your session has ended. Please sign in again.');

// ---------- access tokens ----------

/** Short-lived token for `Authorization: Bearer`. Holds only the user id; role is read from the DB. */
export async function signAccessToken(userId) {
  return new SignJWT({ typ: 'access' })
    .setProtectedHeader({ alg: ALG })
    .setSubject(String(userId))
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(accessKey());
}

/** Returns `{ userId, issuedAt }` (issuedAt in seconds), or throws 401 (TOKEN_EXPIRED when it only needs a refresh). */
export async function verifyAccessToken(token) {
  try {
    const { payload } = await jwtVerify(token, accessKey(), {
      algorithms: [ALG],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    if (payload.typ !== 'access' || !payload.sub) throw new Error('not an access token');
    return { userId: payload.sub, issuedAt: payload.iat };
  } catch (err) {
    if (err instanceof joseErrors.JWTExpired) {
      const expired = new ApiError(401, 'TOKEN_EXPIRED', 'Access token has expired');
      // The signature was checked before expiry, so this id is genuine.
      expired.userId = err.payload?.typ === 'access' ? err.payload.sub : undefined;
      throw expired;
    }
    throw ApiError.unauthorized('Invalid access token');
  }
}

// ---------- refresh sessions ----------

async function signRefreshToken(session) {
  return new SignJWT({ typ: 'refresh' })
    .setProtectedHeader({ alg: ALG })
    .setSubject(String(session.user))
    .setJti(session.jti)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(session.expiresAt)
    .sign(refreshKey());
}

/** Reads a refresh token; returns its jti, or null if it is not a valid refresh token. */
async function readRefreshToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const { payload } = await jwtVerify(token, refreshKey(), {
      algorithms: [ALG],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    return payload.typ === 'refresh' && payload.jti ? payload.jti : null;
  } catch {
    return null;
  }
}

/**
 * Starts a session for a signed-in user.
 * Pass `expiresAt` + `fixedExpiry: true` for sessions that must end at a set time (admins).
 * @returns {{ accessToken, refreshToken, refreshExpiresAt: Date, remember: boolean }}
 */
export async function createSession(
  user,
  { remember = false, userAgent, expiresAt, fixedExpiry = false } = {},
) {
  const ttl = remember ? REFRESH_TTL_REMEMBER_MS : REFRESH_TTL_SESSION_MS;
  const session = await RefreshSession.create({
    jti: randomUUID(),
    user: user._id,
    remember,
    fixedExpiry,
    expiresAt: expiresAt ?? new Date(Date.now() + ttl),
    userAgent: userAgent?.slice(0, 300),
  });

  return {
    accessToken: await signAccessToken(user._id),
    refreshToken: await signRefreshToken(session),
    refreshExpiresAt: session.expiresAt,
    remember,
  };
}

/**
 * Swaps a refresh token for a new access token and a new refresh token (rotation).
 * - Old token used again within the grace period (another tab): new access token only,
 *   refreshToken is null and the cookie should be left alone.
 * - Old token used again later: treated as stolen, every session of that user ends.
 * @returns {{ user, accessToken, refreshToken: string|null, refreshExpiresAt?: Date, remember?: boolean }}
 */
export async function rotateSession(token, { userAgent } = {}) {
  const jti = await readRefreshToken(token);
  if (!jti) throw sessionExpired();

  const now = new Date();
  // Atomic: only one request can rotate a given session.
  const current = await RefreshSession.findOneAndUpdate(
    { jti, rotatedAt: { $exists: false }, expiresAt: { $gt: now } },
    { $set: { rotatedAt: now } },
  );

  if (!current) {
    const old = await RefreshSession.findOne({ jti });
    if (old?.rotatedAt && now - old.rotatedAt <= REFRESH_REUSE_GRACE_MS) {
      const user = await User.findById(old.user);
      if (!user) throw sessionExpired();
      return { user, accessToken: await signAccessToken(user._id), refreshToken: null };
    }
    if (old?.rotatedAt) {
      console.warn(`[auth] refresh token reused for user ${old.user}; ending all their sessions`);
      await RefreshSession.deleteMany({ user: old.user });
    }
    throw sessionExpired();
  }

  const user = await User.findById(current.user);
  if (!user) {
    await RefreshSession.deleteMany({ user: current.user });
    throw sessionExpired();
  }

  const next = await createSession(user, {
    remember: current.remember,
    userAgent,
    // Fixed (admin) sessions keep their original end time.
    ...(current.fixedExpiry ? { fixedExpiry: true, expiresAt: current.expiresAt } : {}),
  });
  return { user, ...next };
}

/** Ends the session behind a refresh token (logout). Unknown or invalid tokens are ignored. */
export async function endSession(token) {
  const jti = await readRefreshToken(token);
  if (jti) await RefreshSession.deleteOne({ jti });
}
