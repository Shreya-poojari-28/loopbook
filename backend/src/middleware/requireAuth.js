import mongoose from 'mongoose';

import { User } from '../models/User.js';
import { verifyAccessToken } from '../services/token.service.js';
import { ApiError } from '../utils/ApiError.js';

/** Reads `Authorization: Bearer <token>` and loads the user from the database. Throws 401. */
async function authenticate(req) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    throw ApiError.unauthorized('Please sign in');
  }

  const { userId, issuedAt } = await verifyAccessToken(token);
  const user = await User.findById(userId);
  if (!user) throw ApiError.unauthorized('Please sign in');
  // From before a password reset. TOKEN_EXPIRED makes the frontend refresh, which fails as
  // the reset ended every session, so it signs out. iat is in whole seconds.
  if (user.passwordChangedAt && issuedAt < Math.floor(user.passwordChangedAt / 1000)) {
    throw new ApiError(401, 'TOKEN_EXPIRED', 'Access token has expired');
  }
  return user;
}

/**
 * Lets the request through only with a valid access token and puts the user on req.user.
 * The user (and role) comes from the database, so role changes and deleted accounts apply at once.
 * Errors: 401 UNAUTHORIZED, or 401 TOKEN_EXPIRED when the frontend should call /auth/refresh.
 */
export async function requireAuth(req, res, next) {
  req.user = await authenticate(req);
  next();
}

/**
 * Allows only the given roles. Use after requireAuth:
 *   router.get('/inbox', requireAuth, requireRole('crocheter'), handler)
 * Other signed-in users get 403 FORBIDDEN.
 */
export function requireRole(...roles) {
  if (roles.length === 0) throw new Error('requireRole needs at least one role');
  return (req, res, next) => {
    if (!req.user) throw ApiError.unauthorized('Please sign in');
    if (!roles.includes(req.user.role)) throw ApiError.forbidden();
    next();
  };
}

/** Same body as notFound, so a hidden route looks exactly like one that doesn't exist. */
const looksMissing = (req) => ApiError.notFound(`No route for ${req.method} ${req.originalUrl}`);

/**
 * Guard for the hidden admin area (/api/v1/admin/*).
 * Anyone who is not a signed-in admin (signed out, bad token, customer, crocheter)
 * gets the ordinary 404, so the admin API can't be discovered.
 * One exception: an admin whose access token merely expired gets 401 TOKEN_EXPIRED,
 * so the admin frontend knows to refresh.
 */
export async function requireAdmin(req, res, next) {
  let user;
  try {
    user = await authenticate(req);
  } catch (err) {
    if (err.code === 'TOKEN_EXPIRED' && mongoose.isValidObjectId(err.userId)) {
      const owner = await User.findById(err.userId).select('role').lean();
      if (owner?.role === 'admin') throw err;
    }
    throw looksMissing(req);
  }

  if (user.role !== 'admin') throw looksMissing(req);
  req.user = user;
  next();
}

/**
 * For public routes that show more to some users (e.g. an admin previewing a draft).
 * Sets req.user when a valid token is sent and carries on as signed out otherwise.
 * An expired token still gets 401 TOKEN_EXPIRED, so the frontend refreshes and retries
 * instead of silently seeing the signed-out version.
 */
export async function optionalAuth(req, res, next) {
  if (!req.get('authorization')) return next();
  try {
    req.user = await authenticate(req);
  } catch (err) {
    if (err.code === 'TOKEN_EXPIRED') throw err;
  }
  next();
}
