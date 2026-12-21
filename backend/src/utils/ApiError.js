/**
 * An error that is safe to show to the client.
 * Throw it anywhere (controllers, services, middleware); errorHandler turns it into
 * { success: false, error: { code, message, fields } } with the given status.
 */
export class ApiError extends Error {
  /**
   * @param {number} status   HTTP status code
   * @param {string} code     machine-readable code, e.g. 'NOT_FOUND'
   * @param {string} message  human-readable message
   * @param {Record<string, string>} [fields] per-field messages, e.g. { email: 'is taken' }
   */
  constructor(status, code, message, fields) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }

  static badRequest(message = 'Bad request', fields) {
    return new ApiError(400, 'BAD_REQUEST', message, fields);
  }

  static validation(fields, message = 'Some fields are invalid') {
    return new ApiError(400, 'VALIDATION_ERROR', message, fields);
  }

  static unauthorized(message = 'Please sign in') {
    return new ApiError(401, 'UNAUTHORIZED', message);
  }

  static forbidden(message = 'You do not have access to this') {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Not found') {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message = 'Already exists', fields) {
    return new ApiError(409, 'CONFLICT', message, fields);
  }

  static tooManyRequests(message = 'Too many requests, please try again later') {
    return new ApiError(429, 'TOO_MANY_REQUESTS', message);
  }
}
