import { Notification } from '../models/Notification.js';

export function serializeNotification(doc) {
  return {
    id: String(doc._id),
    recipientId: String(doc.recipientId),
    villageId: doc.villageId,
    type: doc.type,
    titleKey: doc.titleKey,
    messageKey: doc.messageKey,
    metadata: doc.metadata || {},
    entityType: doc.entityType,
    entityId: String(doc.entityId),
    isRead: Boolean(doc.isRead),
    readAt: doc.readAt || null,
    createdAt: doc.createdAt
  };
}

export function getUserRoom(userId) {
  return `user:${String(userId)}`;
}

async function emitNotificationToUser(io, recipientId, serialized) {
  if (!io) return;
  const room = getUserRoom(recipientId);
  io.to(room).emit('notification:new', serialized);

  try {
    const unreadCount = await Notification.countDocuments({
      recipientId,
      isRead: false
    });
    io.to(room).emit('notification:unread_count', { unreadCount });
  } catch {
    // Do not fail primary mutation if live unread count broadcast fails
  }
}

export async function createAndDeliverNotification({
  io,
  recipientId,
  villageId,
  type,
  titleKey,
  messageKey,
  metadata = {},
  entityType,
  entityId
}) {
  const doc = await Notification.create({
    recipientId,
    villageId,
    type,
    titleKey,
    messageKey,
    metadata,
    entityType,
    entityId,
    isRead: false
  });

  const serialized = serializeNotification(doc);
  await emitNotificationToUser(io, recipientId, serialized);
  return serialized;
}

export const complaintNotificationDispatcher = {
  async onComplaintCreated({ io, officerId, complaint }) {
    if (!officerId) return null;
    return createAndDeliverNotification({
      io,
      recipientId: officerId,
      villageId: complaint.villageId,
      type: 'COMPLAINT_CREATED',
      titleKey: 'notifications.complaintCreated.title',
      messageKey: 'notifications.complaintCreated.body',
      metadata: {
        complaintNumber: complaint.complaintNumber,
        category: complaint.category,
        otherCategoryText: complaint.otherCategoryText || '',
        visibility: complaint.visibility
      },
      entityType: 'complaint',
      entityId: complaint._id
    });
  },

  async onComplaintStatusUpdated({ io, complaint, status, note }) {
    // Strictly notify ONLY the submitting citizen (never broadcast even for public complaints)
    return createAndDeliverNotification({
      io,
      recipientId: complaint.citizenId,
      villageId: complaint.villageId,
      type: 'COMPLAINT_STATUS_UPDATED',
      titleKey: 'notifications.complaintStatusUpdated.title',
      messageKey: 'notifications.complaintStatusUpdated.body',
      metadata: {
        complaintNumber: complaint.complaintNumber,
        status,
        note
      },
      entityType: 'complaint',
      entityId: complaint._id
    });
  },

  async onComplaintDeleted({ io, complaint, deletionReason }) {
    // Strictly notify ONLY the submitting citizen, including mandatory deletion reason
    return createAndDeliverNotification({
      io,
      recipientId: complaint.citizenId,
      villageId: complaint.villageId,
      type: 'COMPLAINT_DELETED',
      titleKey: 'notifications.complaintDeleted.title',
      messageKey: 'notifications.complaintDeleted.body',
      metadata: {
        complaintNumber: complaint.complaintNumber,
        deletionReason
      },
      entityType: 'complaint',
      entityId: complaint._id
    });
  }
};
