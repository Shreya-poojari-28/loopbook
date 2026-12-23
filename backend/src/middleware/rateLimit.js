import { rateLimit as expressRateLimit, MINUTE, HOUR } from 'express-rate-limit';

import { ApiError } from '../utils/ApiError.js';

/**
 * Makes a rate limiter that answers in the standard error shape
 * (429 TOO_MANY_REQUESTS) and sends RateLimit / Retry-After headers.
 *
 * Counts are kept in memory per IP, which is fine for one server instance.
 * With more than one instance, pass a shared `store` (e.g. Redis).
 *
 * @param {object} options
 * @param {number} options.windowMs  length of the window in ms
 * @param {number} options.limit     requests allowed per IP per window
 * @param {string} [options.message] shown to the client when blocked
 * @param {object} [options.rest]    any other express-rate-limit option (skip, keyGenerator, store...)
 */
export function rateLimit({ windowMs, limit, message, ...rest }) {
  return expressRateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) => next(ApiError.tooManyRequests(message)),
    ...rest,
  });
}

/** Whole API, as a safety net. Health checks are not counted. */
export const apiLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  limit: 300,
  skip: (req) => req.path === '/health',
});

/** Login, register, refresh (BE-8, BE-9). */
export const authLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  limit: 10,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

/** Hidden admin login (BE-11): 5 tries per 15 minutes, as in DESIGN. */
export const adminLoginLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  limit: 5,
  message: 'Too many attempts. Please wait 15 minutes and try again.',
});

/** Asking for a password reset email (BE-37). */
export const forgotPasswordLimiter = rateLimit({
  windowMs: HOUR,
  limit: 5,
  message: 'Too many reset emails asked for. Please try again in an hour.',
});

/** Setting a new password with the emailed link (BE-37). */
export const resetPasswordLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  limit: 10,
  message: 'Too many attempts. Please wait 15 minutes and try again.',
});

/** Public forms with no login: send request, custom request (BE-19, BE-23). */
export const publicFormLimiter = rateLimit({
  windowMs: HOUR,
  limit: 10,
  message: 'You have sent a lot of requests. Please try again in an hour.',
});
