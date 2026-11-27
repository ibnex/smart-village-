import mongoose from 'mongoose';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, COMPLAINT_VISIBILITIES } from '../utils/enums.js';

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
      enum: COMPLAINT_STATUSES
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedByNameSnapshot: {
      type: String,
      required: true,
      trim: true
    },
    updatedByRole: {
      type: String,
      required: true,
      enum: ['citizen', 'officer']
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const photoSchema = new mongoose.Schema(
  {
    publicId: { type: String, required: true },
    accessMode: { type: String, required: true, enum: ['public', 'authenticated'] },
    secureUrl: { type: String, default: null },
    mimeType: { type: String, required: true },
    bytes: { type: Number, required: true }
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    villageId: {
      type: String,
      required: true,
      trim: true
    },
    citizenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    citizenNameSnapshot: {
      type: String,
      required: true,
      trim: true
    },
    citizenPhoneSnapshot: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      required: true,
      enum: COMPLAINT_CATEGORIES
    },
    otherCategoryText: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ''
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000
    },
    areaLocality: {
      type: String,
      trim: true,
      maxlength: 200,
      default: ''
    },
    nearbyLandmark: {
      type: String,
      trim: true,
      maxlength: 200,
      default: ''
    },
    additionalDirections: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    visibility: {
      type: String,
      required: true,
      enum: COMPLAINT_VISIBILITIES
    },
    photo: {
      type: photoSchema,
      default: null
    },
    status: {
      type: String,
      required: true,
      enum: COMPLAINT_STATUSES,
      default: 'SUBMITTED'
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: []
    },
    isDeleted: {
      type: Boolean,
      default: false
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    deletedByNameSnapshot: {
      type: String,
      trim: true,
      default: ''
    },
    deletedAt: {
      type: Date,
      default: null
    },
    deletionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

complaintSchema.index({ villageId: 1, isDeleted: 1, visibility: 1, createdAt: -1 });
complaintSchema.index({ citizenId: 1, isDeleted: 1, visibility: 1, createdAt: -1 });
complaintSchema.index({ villageId: 1, isDeleted: 1, status: 1, category: 1 });

export const Complaint = mongoose.model('Complaint', complaintSchema);
