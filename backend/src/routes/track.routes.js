import { Router } from 'express';

import { track } from '../controllers/request.controller.js';

const router = Router();

router.get('/:code', track);

export default router;
