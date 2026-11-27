import mongoose from 'mongoose';
import { LANGUAGES, OFFICER_ACCOUNT_STATUSES, ROLES } from '../utils/enums.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      match: /^[6-9]\d{9}$/
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      required: true,
      enum: Object.values(ROLES)
    },
    villageId: {
      type: String,
      trim: true,
      default: null
    },
    requestedVillageId: {
      type: String,
      trim: true,
      default: null
    },
    accountStatus: {
      type: String,
      enum: [...Object.values(OFFICER_ACCOUNT_STATUSES), null],
      default: null
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    },
    preferredLanguage: {
      type: String,
      enum: LANGUAGES,
      default: 'en'
    },
    refreshTokenHash: {
      type: String,
      default: null,
      select: false
    }
  },
  {
    timestamps: true
  }
);

// Concurrency-safe database guarantee: at most ONE approved Village Officer per villageId.
userSchema.index(
  { villageId: 1 },
  {
    unique: true,
    name: 'unique_approved_officer_per_village',
    partialFilterExpression: {
      role: ROLES.OFFICER,
      accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
      villageId: { $type: 'string' }
    }
  }
);

userSchema.index({ role: 1, accountStatus: 1, createdAt: -1 });
userSchema.index({ villageId: 1, role: 1 });

userSchema.methods.toSafeProfile = function toSafeProfile() {
  return {
    id: String(this._id),
    name: this.name,
    phone: this.phone,
    role: this.role,
    villageId: this.villageId || null,
    requestedVillageId: this.requestedVillageId || null,
    accountStatus: this.role === ROLES.OFFICER ? this.accountStatus : null,
    rejectionReason: this.role === ROLES.OFFICER && this.accountStatus === OFFICER_ACCOUNT_STATUSES.REJECTED
      ? this.rejectionReason
      : undefined,
    preferredLanguage: this.preferredLanguage,
    createdAt: this.createdAt
  };
};

export const User = mongoose.model('User', userSchema);
