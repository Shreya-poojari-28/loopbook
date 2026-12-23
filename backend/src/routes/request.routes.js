import { Router } from 'express';

import {
  inbox,
  progress,
  saveProgress,
  show,
  toDesign,
  updateStatus,
} from '../controllers/inbox.controller.js';
import { mine } from '../controllers/request.controller.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.validators.js';
import {
  inboxQuery,
  mineQuery,
  progressSchema,
  statusChangeSchema,
  toDesignSchema,
} from '../validators/request.validators.js';

const router = Router();

// Requests the signed-in person sent. Any role: a customer who became a crocheter keeps theirs.
router.get('/mine', requireAuth, validate({ query: mineQuery }), mine);

// Everything below is the signed-in crocheter's own requests.
router.use(requireAuth, requireRole('crocheter'));

router.get('/inbox', validate({ query: inboxQuery }), inbox);
router.get('/:id', validate({ params: idParams }), show);
router.patch('/:id/status', validate({ params: idParams, body: statusChangeSchema }), updateStatus);
router.get('/:id/progress', validate({ params: idParams }), progress);
router.patch('/:id/progress', validate({ params: idParams, body: progressSchema }), saveProgress);
router.post('/:id/to-design', validate({ params: idParams, body: toDesignSchema }), toDesign);

export default router;
