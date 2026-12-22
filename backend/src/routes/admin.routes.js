import { Router } from 'express';

import * as admin from '../controllers/admin.controller.js';
import * as reviews from '../controllers/review.controller.js';
import { requireAdmin } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import {
  actionsQuery,
  adminDesignsQuery,
  hideSchema,
  roleSchema,
  statsQuery,
  usersQuery,
} from '../validators/admin.validators.js';
import { idParams } from '../validators/common.validators.js';
import { reviewDecisionSchema, reviewListQuery } from '../validators/review.validators.js';

/**
 * Hidden admin API: /api/v1/admin/*.
 * requireAdmin runs for every path here, including ones that don't exist,
 * so non-admins get the same 404 whether or not a route is real.
 */
const router = Router();

router.use(requireAdmin);

router.get('/stats', validate({ query: statsQuery }), admin.stats);

router.get('/users', validate({ query: usersQuery }), admin.users);
router.patch('/users/:id/role', validate({ params: idParams, body: roleSchema }), admin.role);

router.get('/designs', validate({ query: adminDesignsQuery }), admin.designs);
router.get('/designs/:id', validate({ params: idParams }), admin.design);
router.patch('/designs/:id/hide', validate({ params: idParams, body: hideSchema }), admin.hide);

// Originals shared with the library.
router.get('/reviews', validate({ query: reviewListQuery }), reviews.list);
router.patch(
  '/reviews/:id',
  validate({ params: idParams, body: reviewDecisionSchema }),
  reviews.decide,
);

// Who did what.
router.get('/actions', validate({ query: actionsQuery }), admin.actions);

export default router;
