import mongoose from 'mongoose';
import { STATISTIC_FIELDS } from '../utils/enums.js';

const statisticCorrectionSchema = new mongoose.Schema(
  {
    villageId: {
      type: String,
      required: true,
      trim: true
    },
    fieldName: {
      type: String,
      required: true,
      enum: STATISTIC_FIELDS
    },
    originalValue: {
      type: Number,
      default: null
    },
    previousValue: {
      type: Number,
      default: null
    },
    correctedValue: {
      type: Number,
      required: true,
      min: 0
    },
    correctionReason: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 500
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
    }
  },
  {
    timestamps: { createdAt: 'updatedAt', updatedAt: false }
  }
);

statisticCorrectionSchema.index({ villageId: 1, fieldName: 1, updatedAt: -1 });

export const StatisticCorrection = mongoose.model('StatisticCorrection', statisticCorrectionSchema);
