import { Notification } from '../models/Notification.js';
import { serializeNotification } from '../services/notification.service.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function listNotifications(req, res) {
  const { unreadOnly, page, limit } = req.query;
  const recipientId = req.user.id;

  const filter = { recipientId };
  if (unreadOnly) filter.isRead = false;

  const skip = (page - 1) * limit;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientId, isRead: false })
  ]);

  return sendSuccess(res, {
    data: {
      notifications: items.map(serializeNotification),
      unreadCount
    },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
  });
}

export async function getUnreadCount(req, res) {
  const unreadCount = await Notification.countDocuments({
    recipientId: req.user.id,
    isRead: false
  });

  return sendSuccess(res, {
    data: { unreadCount }
  });
}

export async function markNotificationRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipientId: req.user.id },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );

  if (!notification) {
    throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
  }

  return sendSuccess(res, {
    message: 'Notification marked as read.',
    data: { notification: serializeNotification(notification) }
  });
}

export async function markAllNotificationsRead(req, res) {
  const result = await Notification.updateMany(
    { recipientId: req.user.id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return sendSuccess(res, {
    message: 'All notifications marked as read.',
    data: { updatedCount: result.modifiedCount ?? 0 }
  });
}
