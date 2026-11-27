import { Router } from 'express';
import healthRoutes from './health.routes.js';
import locationRoutes from './location.routes.js';
import authRoutes from './auth.routes.js';
import villageRoutes from './village.routes.js';
import projectRoutes from './project.routes.js';
import complaintRoutes from './complaint.routes.js';
import notificationRoutes from './notification.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/locations', locationRoutes);
router.use('/auth', authRoutes);
router.use('/village', villageRoutes);
router.use('/projects', projectRoutes);
router.use('/complaints', complaintRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);

export default router;
