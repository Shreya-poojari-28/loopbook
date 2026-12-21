import { Router } from 'express';

import { sendCustomRequest, sendRequest } from '../controllers/request.controller.js';
import { mine, putOfferings, show, updateMine } from '../controllers/shop.controller.js';
import { publicFormLimiter } from '../middleware/rateLimit.js';
import { refUpload } from '../middleware/refUpload.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { createRequestSchema, customRequestSchema } from '../validators/request.validators.js';
import { offeringsSchema, updateShopSchema } from '../validators/shop.validators.js';

const router = Router();
const crocheterOnly = [requireAuth, requireRole('crocheter')];

// /me before /:handle ("me" is also a reserved handle).
router.get('/me', ...crocheterOnly, mine);
router.patch('/me', ...crocheterOnly, validate({ body: updateShopSchema }), updateMine);
router.put('/me/offerings', ...crocheterOnly, validate({ body: offeringsSchema }), putOfferings);

router.get('/:handle', show);
// No login: anyone with the shop link can send a request.
router.post(
  '/:handle/requests',
  publicFormLimiter,
  validate({ body: createRequestSchema }),
  sendRequest,
);
// Custom request: multipart form with up to 3 reference photos. The limiter runs before
// any file is read, and every field is checked before photos are uploaded.
router.post(
  '/:handle/custom-requests',
  publicFormLimiter,
  refUpload,
  validate({ body: customRequestSchema }),
  sendCustomRequest,
);

export default router;
