import { Router } from 'express';

import { requireAuth, requireRole } from '../middleware/requireAuth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { createUploadSignature } from '../services/upload.service.js';
import { ok } from '../utils/respond.js';

const router = Router();

// Each signature allows one upload; 60 per 15 minutes is plenty for filling in a design.
const signatureLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  message: 'Too many uploads. Try again in a few minutes.',
});

// Admins upload library designs; crocheters upload their own originals (BE-24).
router.post(
  '/signature',
  requireAuth,
  requireRole('admin', 'crocheter'),
  signatureLimiter,
  (req, res) => ok(res, createUploadSignature()),
);

export default router;
