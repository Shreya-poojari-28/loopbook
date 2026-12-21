import multer from 'multer';

import { REF_LIMITS } from '../services/refs.service.js';
import { ApiError } from '../utils/ApiError.js';

const parse = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: REF_LIMITS.files,
    fileSize: REF_LIMITS.bytes,
    fields: 30,
    fieldSize: 10 * 1024,
    parts: 40,
  },
}).array('photos', REF_LIMITS.files);

const MESSAGES = {
  LIMIT_FILE_SIZE: 'Each photo can be at most 5 MB',
  LIMIT_FILE_COUNT: 'Add at most 3 photos',
  LIMIT_UNEXPECTED_FILE: 'Add at most 3 photos, in the "photos" field',
  LIMIT_FIELD_VALUE: 'A field is too long',
  LIMIT_FIELD_COUNT: 'Too many fields',
  LIMIT_PART_COUNT: 'Too many fields',
};

/**
 * Reads multipart/form-data with up to 3 photos (kept in memory, 5 MB each) into req.files
 * and the text fields into req.body. JSON bodies pass straight through (no photos).
 * Multer's errors become our usual 400 / 413 shape.
 */
export function refUpload(req, res, next) {
  parse(req, res, (err) => {
    if (!err) {
      req.files ??= [];
      return next();
    }
    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const message = MESSAGES[err.code] ?? 'Could not read the form';
      return next(
        new ApiError(status, status === 413 ? 'PAYLOAD_TOO_LARGE' : 'VALIDATION_ERROR', message, {
          photos: message,
        }),
      );
    }
    return next(ApiError.badRequest('Could not read the form. Please try again'));
  });
}
