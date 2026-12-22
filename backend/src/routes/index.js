import { Router } from 'express';

import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import categoryRoutes from './category.routes.js';
import designRoutes from './design.routes.js';
import healthRoutes from './health.routes.js';
import requestRoutes from './request.routes.js';
import shopRoutes from './shop.routes.js';
import trackRoutes from './track.routes.js';
import uploadRoutes from './upload.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/designs', designRoutes);
router.use('/uploads', uploadRoutes);
router.use('/shops', shopRoutes);
router.use('/track', trackRoutes);
router.use('/requests', requestRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);

export default router;
