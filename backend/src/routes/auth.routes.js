import { Router } from 'express';

import {
  adminLogin,
  login,
  logout,
  me,
  refresh,
  register,
} from '../controllers/auth.controller.js';
import { adminLoginLimiter, authLimiter } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { adminLoginSchema, loginSchema, registerSchema } from '../validators/auth.validators.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), register);
router.post('/login', authLimiter, validate({ body: loginSchema }), login);
// Hidden: not linked from the site. 5 attempts per 15 minutes per IP.
router.post('/admin/login', adminLoginLimiter, validate({ body: adminLoginSchema }), adminLogin);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', requireAuth, me);

export default router;
