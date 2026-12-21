import { ApiError } from '../utils/ApiError.js';

/** Runs after every route: anything that reaches it has no matching route. */
export function notFound(req, res, next) {
  next(ApiError.notFound(`No route for ${req.method} ${req.originalUrl}`));
}
