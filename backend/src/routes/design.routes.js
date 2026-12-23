import { Router } from 'express';

import { create, remove, update } from '../controllers/design.controller.js';
import { kit, list, shops, show } from '../controllers/gallery.controller.js';
import * as originals from '../controllers/original.controller.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.validators.js';
import {
  createDesignSchema,
  createOriginalSchema,
  listDesignsQuery,
  slugParams,
  updateDesignSchema,
  updateOriginalSchema,
} from '../validators/design.validators.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];
const crocheterOnly = [requireAuth, requireRole('crocheter')];

// Crocheters' own originals. Must come before /:slug.
router.get('/mine', ...crocheterOnly, originals.list);
router.post('/mine', ...crocheterOnly, validate({ body: createOriginalSchema }), originals.create);
router.get('/mine/:id', ...crocheterOnly, validate({ params: idParams }), originals.show);
router.patch(
  '/mine/:id',
  ...crocheterOnly,
  validate({ params: idParams, body: updateOriginalSchema }),
  originals.update,
);
router.delete('/mine/:id', ...crocheterOnly, validate({ params: idParams }), originals.remove);
router.post('/mine/:id/share', ...crocheterOnly, validate({ params: idParams }), originals.share);

// Public gallery and design page.
router.get('/', validate({ query: listDesignsQuery }), list);
router.get('/:slug', optionalAuth, validate({ params: slugParams }), show);
router.get('/:slug/shops', validate({ params: slugParams }), shops);
router.get('/:slug/kit', optionalAuth, validate({ params: slugParams }), kit);

// Admin: library designs.
router.post('/', ...adminOnly, validate({ body: createDesignSchema }), create);
router.patch(
  '/:id',
  ...adminOnly,
  validate({ params: idParams, body: updateDesignSchema }),
  update,
);
router.delete('/:id', ...adminOnly, validate({ params: idParams }), remove);

export default router;
