import { Router } from 'express';

import { sendCustomRequest, sendRequest } from '../controllers/request.controller.js';
import { list, mine, putOfferings, show, updateMine } from '../controllers/shop.controller.js';
import { publicFormLimiter } from '../middleware/rateLimit.js';
import { refUpload } from '../middleware/refUpload.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { createRequestSchema, customRequestSchema } from '../validators/request.validators.js';
import {
  listShopsQuery,
  offeringsSchema,
  updateShopSchema,
} from '../validators/shop.validators.js';

const router = Router();
const crocheterOnly = [requireAuth, requireRole('crocheter')];

router.get('/', validate({ query: listShopsQuery }), list);

// /me before /:handle ("me" is also a reserved handle).
router.get('/me', ...crocheterOnly, mine);
router.patch('/me', ...crocheterOnly, validate({ body: updateShopSchema }), updateMine);
router.put('/me/offerings', ...crocheterOnly, validate({ body: offeringsSchema }), putOfferings);

router.get('/:handle', show);
// No login: anyone with the shop link can send a request. Signed-in customers also get it in
// their own list. Sign-in is checked before the limiter, so a request sent again after an
// expired token doesn't count twice.
router.post(
  '/:handle/requests',
  optionalAuth,
  publicFormLimiter,
  validate({ body: createRequestSchema }),
  sendRequest,
);
// Custom request: multipart form with up to 3 reference photos. The limiter runs before
// any file is read, and every field is checked before photos are uploaded. Sign-in is checked
// after the files are read: answering 401 mid-upload drops the connection, and the frontend
// couldn't refresh the token and send again.
router.post(
  '/:handle/custom-requests',
  publicFormLimiter,
  refUpload,
  optionalAuth,
  validate({ body: customRequestSchema }),
  sendCustomRequest,
);

export default router;
