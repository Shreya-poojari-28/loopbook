import mongoose from 'mongoose';
import { ZodError } from 'zod';

import { ApiError } from '../utils/ApiError.js';

/** { 'pattern.rows.0': 'Required' } from a ZodError, first message per field. */
function zodFields(err) {
  const fields = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    fields[key] ??= issue.message;
  }
  return fields;
}

/** Turns any thrown value into an ApiError the client can see. */
function toApiError(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof ZodError) return ApiError.validation(zodFields(err));

  if (err instanceof mongoose.Error.ValidationError) {
    const fields = Object.fromEntries(
      Object.entries(err.errors).map(([key, value]) => [key, value.message]),
    );
    return ApiError.validation(fields);
  }

  if (err instanceof mongoose.Error.CastError) {
    return new ApiError(400, 'INVALID_ID', `Invalid ${err.path}`, {
      [err.path]: `"${err.value}" is not a valid id`,
    });
  }

  // MongoDB unique index violation, e.g. an email or slug that is taken.
  if (err?.code === 11000) {
    const keys = Object.keys(err.keyValue ?? err.keyPattern ?? {});
    const fields = Object.fromEntries(keys.map((key) => [key, 'is already taken']));
    return ApiError.conflict('Already exists', keys.length ? fields : undefined);
  }

  // Errors from express.json() (body-parser).
  if (err?.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (err?.type === 'entity.too.large') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }

  // Other client errors from Express or libraries (http-errors style, expose = true).
  const status = err?.status ?? err?.statusCode;
  if (Number.isInteger(status) && status >= 400 && status < 500 && err.expose) {
    return new ApiError(status, 'BAD_REQUEST', err.message);
  }

  return null;
}

/**
 * Central error handler. Must be the last app.use().
 * Every error leaves as { success: false, error: { code, message, fields? } }.
 * Unknown errors become a 500 with a generic message; details go to the log only.
 */
// Express recognises error handlers by their four arguments, so `next` must stay.
export function errorHandler(err, req, res, next) {
  const apiError = toApiError(err);

  if (res.headersSent) {
    console.error(`[error] after response was sent: ${req.method} ${req.originalUrl}`, err);
    return req.socket.destroy();
  }

  if (!apiError) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, err);
    return res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
    });
  }

  if (apiError.status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  }

  const error = { code: apiError.code, message: apiError.message };
  if (apiError.fields && Object.keys(apiError.fields).length) error.fields = apiError.fields;

  return res.status(apiError.status).json({ success: false, error });
}
