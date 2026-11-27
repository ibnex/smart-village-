import mongoose from 'mongoose';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../utils/enums.js';

const progressHistoryEntrySchema = new mongoose.Schema(
  {
    progress: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    status: {
      type: String,
      required: true,
      enum: PROJECT_STATUSES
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
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    villageId: {
      type: String,
      required: true,
      trim: true
    },
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    officerName: {
      type: String,
      required: true,
      trim: true
    },
    projectName: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150
    },
    category: {
      type: String,
      required: true,
      enum: PROJECT_CATEGORIES
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000
    },
    budget: {
      type: Number,
      required: true,
      min: 0
    },
    startDate: {
      type: Date,
      required: true
    },
    expectedEndDate: {
      type: Date,
      required: true
    },
    progress: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 0
    },
    status: {
      type: String,
      required: true,
      enum: PROJECT_STATUSES,
      default: 'PLANNED'
    },
    progressHistory: {
      type: [progressHistoryEntrySchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

projectSchema.index({ villageId: 1, status: 1, createdAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
