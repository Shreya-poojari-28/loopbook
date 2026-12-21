import { Router } from 'express';

import { create, list, remove, update } from '../controllers/category.controller.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validators.js';
import { idParams } from '../validators/common.validators.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];

router.get('/', list);
router.post('/', ...adminOnly, validate({ body: createCategorySchema }), create);
router.patch(
  '/:id',
  ...adminOnly,
  validate({ params: idParams, body: updateCategorySchema }),
  update,
);
router.delete('/:id', ...adminOnly, validate({ params: idParams }), remove);

export default router;
