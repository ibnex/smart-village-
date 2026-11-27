import mongoose from 'mongoose';
import { NOTIFICATION_TYPES } from '../utils/enums.js';

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    villageId: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      required: true,
      enum: NOTIFICATION_TYPES
    },
    titleKey: {
      type: String,
      required: true,
      trim: true
    },
    messageKey: {
      type: String,
      required: true,
      trim: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    entityType: {
      type: String,
      required: true,
      enum: ['complaint', 'project']
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    isRead: {
      type: Boolean,
      default: false
    },
    readAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
