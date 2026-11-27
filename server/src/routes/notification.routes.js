import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller.js';
import { requireAuth, requireVillageScopedUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { mongoIdParamSchema } from '../validators/admin.validator.js';
import { listNotificationsQuerySchema } from '../validators/notification.validator.js';

const router = Router();

router.use(requireAuth, requireVillageScopedUser);

router.get(
  '/',
  validate({ query: listNotificationsQuerySchema }),
  asyncHandler(notificationController.listNotifications)
);

router.get('/unread-count', asyncHandler(notificationController.getUnreadCount));

router.patch('/read-all', asyncHandler(notificationController.markAllNotificationsRead));

router.patch(
  '/:id/read',
  validate({ params: mongoIdParamSchema }),
  asyncHandler(notificationController.markNotificationRead)
);

export default router;
