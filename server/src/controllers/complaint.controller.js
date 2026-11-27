import crypto from 'node:crypto';
import { Complaint } from '../models/Complaint.js';
import { User } from '../models/User.js';
import { generateAuthorizedPhotoUrl, uploadComplaintPhoto } from '../services/media.service.js';
import { AppError } from '../utils/AppError.js';
import { OFFICER_ACCOUNT_STATUSES, ROLES } from '../utils/enums.js';
import { sendSuccess } from '../utils/apiResponse.js';

// Notification dispatcher hook populated cleanly in Phase 9
let notificationDispatcher = null;
export function registerComplaintNotificationDispatcher(dispatcher) {
  notificationDispatcher = dispatcher;
}

function generateComplaintNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `CMP-${year}-${suffix}`;
}

/**
 * Privacy-enforced complaint serializer:
 * - For non-owner citizens viewing public complaints: NEVER expose complainant name, phone, or citizenId.
 * - For private complaint photos: returns short-lived signed URL only for owner or assigned officer.
 */
export function serializeComplaint(doc, viewer) {
  const isOfficer = viewer.role === ROLES.OFFICER;
  const isOwner = String(doc.citizenId) === String(viewer.id);
  const canSeeComplainantIdentity = isOfficer || isOwner;

  const base = {
    id: String(doc._id),
    complaintNumber: doc.complaintNumber,
    villageId: doc.villageId,
    category: doc.category,
    otherCategoryText: doc.category === 'OTHER' ? doc.otherCategoryText || '' : '',
    description: doc.description,
    areaLocality: doc.areaLocality || '',
    nearbyLandmark: doc.nearbyLandmark || '',
    additionalDirections: doc.additionalDirections || '',
    visibility: doc.visibility,
    hasPhoto: Boolean(doc.photo?.publicId),
    photoUrl: doc.photo?.publicId ? generateAuthorizedPhotoUrl(doc.photo) : null,
    status: doc.status,
    statusHistory: (doc.statusHistory || []).map((entry) => ({
      status: entry.status,
      note: entry.note,
      updatedByRole: entry.updatedByRole,
      updatedByName:
        entry.updatedByRole === 'citizen' && !canSeeComplainantIdentity
          ? 'Citizen'
          : entry.updatedByNameSnapshot,
      updatedAt: entry.updatedAt
    })),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };

  if (canSeeComplainantIdentity) {
    base.citizenId = String(doc.citizenId);
    base.citizenName = doc.citizenNameSnapshot;
    if (isOfficer) {
      base.citizenPhone = doc.citizenPhoneSnapshot;
    }
  }

  return base;
}

export async function createComplaint(req, res) {
  const {
    category,
    otherCategoryText,
    description,
    areaLocality,
    nearbyLandmark,
    additionalDirections,
    visibility
  } = req.body;
  const villageId = req.user.villageId;

  let photoMeta = null;
  if (req.file) {
    photoMeta = await uploadComplaintPhoto({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      visibility,
      villageId
    });
  }

  const now = new Date();
  const complaint = await Complaint.create({
    complaintNumber: generateComplaintNumber(),
    villageId,
    citizenId: req.user.id,
    citizenNameSnapshot: req.user.name,
    citizenPhoneSnapshot: req.user.phone,
    category,
    otherCategoryText: category === 'OTHER' ? otherCategoryText : '',
    description,
    areaLocality: areaLocality || '',
    nearbyLandmark: nearbyLandmark || '',
    additionalDirections: additionalDirections || '',
    visibility,
    photo: photoMeta,
    status: 'SUBMITTED',
    statusHistory: [
      {
        status: 'SUBMITTED',
        note: `${visibility === 'private' ? 'Private' : 'Public'} complaint submitted by citizen.`,
        updatedBy: req.user.id,
        updatedByNameSnapshot: req.user.name,
        updatedByRole: 'citizen',
        updatedAt: now
      }
    ]
  });

  const assignedOfficer = await User.findOne({
    role: ROLES.OFFICER,
    accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
    villageId
  })
    .select('_id')
    .lean();

  if (assignedOfficer && notificationDispatcher?.onComplaintCreated) {
    await notificationDispatcher.onComplaintCreated({
      io: req.app?.get?.('io'),
      officerId: assignedOfficer._id,
      complaint
    });
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Complaint submitted successfully.',
    data: {
      complaint: serializeComplaint(complaint, req.user),
      officerAssigned: Boolean(assignedOfficer)
    }
  });
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listPublicVillageComplaints(req, res) {
  const villageId = req.user.villageId;
  const { status, category, q, page, limit } = req.query;

  const filter = {
    villageId,
    isDeleted: false,
    visibility: 'public'
  };
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    // Strictly exclude complainant PII fields on public search
    filter.$or = [
      { complaintNumber: regex },
      { description: regex },
      { areaLocality: regex },
      { nearbyLandmark: regex },
      { otherCategoryText: regex }
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Complaint.countDocuments(filter)
  ]);

  // Force anonymized view for community feed (never expose complainant PII even if requester authored one)
  const anonymizedViewer = { id: '__public_feed__', role: ROLES.CITIZEN };

  return sendSuccess(res, {
    data: {
      complaints: items.map((doc) => serializeComplaint(doc, anonymizedViewer))
    },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
  });
}

export async function listMyComplaints(req, res) {
  const { visibility, status, q, page, limit } = req.query;

  const filter = {
    villageId: req.user.villageId,
    citizenId: req.user.id,
    isDeleted: false
  };
  if (visibility !== 'all') filter.visibility = visibility;
  if (status) filter.status = status;
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { complaintNumber: regex },
      { description: regex },
      { areaLocality: regex },
      { nearbyLandmark: regex },
      { additionalDirections: regex },
      { otherCategoryText: regex }
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Complaint.countDocuments(filter)
  ]);

  return sendSuccess(res, {
    data: {
      complaints: items.map((doc) => serializeComplaint(doc, req.user))
    },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
  });
}

export async function listOfficerComplaints(req, res) {
  const { status, category, visibility, q, page, limit } = req.query;

  const filter = {
    villageId: req.user.villageId,
    isDeleted: false
  };
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (visibility !== 'all') filter.visibility = visibility;
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { complaintNumber: regex },
      { description: regex },
      { areaLocality: regex },
      { nearbyLandmark: regex },
      { additionalDirections: regex },
      { otherCategoryText: regex },
      { citizenNameSnapshot: regex }
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Complaint.countDocuments(filter)
  ]);

  return sendSuccess(res, {
    data: {
      complaints: items.map((doc) => serializeComplaint(doc, req.user))
    },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
  });
}

async function findAuthorizedComplaintForRead(complaintId, viewer) {
  const complaint = await Complaint.findOne({
    _id: complaintId,
    villageId: viewer.villageId,
    isDeleted: false
  }).lean();

  if (!complaint) {
    throw new AppError(404, 'COMPLAINT_NOT_FOUND', 'Complaint not found for your village.');
  }

  const isOwner = String(complaint.citizenId) === String(viewer.id);
  const isOfficer = viewer.role === ROLES.OFFICER;

  if (complaint.visibility === 'private' && !isOwner && !isOfficer) {
    throw new AppError(403, 'PRIVATE_COMPLAINT_FORBIDDEN', 'You do not have permission to view this private complaint.');
  }

  return complaint;
}

export async function getComplaintById(req, res) {
  const complaint = await findAuthorizedComplaintForRead(req.params.id, req.user);
  return sendSuccess(res, {
    data: {
      complaint: serializeComplaint(complaint, req.user)
    }
  });
}

export async function getComplaintPhotoUrl(req, res) {
  const complaint = await findAuthorizedComplaintForRead(req.params.id, req.user);
  if (!complaint.photo?.publicId) {
    throw new AppError(404, 'PHOTO_NOT_FOUND', 'This complaint has no attached photo.');
  }

  const photoUrl = generateAuthorizedPhotoUrl(complaint.photo, 300);
  return sendSuccess(res, {
    data: {
      photoUrl,
      accessMode: complaint.photo.accessMode,
      expiresInSeconds: complaint.photo.accessMode === 'authenticated' ? 300 : null
    }
  });
}

export async function updateComplaintStatus(req, res) {
  const complaint = await Complaint.findOne({
    _id: req.params.id,
    villageId: req.user.villageId,
    isDeleted: false
  });

  if (!complaint) {
    throw new AppError(404, 'COMPLAINT_NOT_FOUND', 'Complaint not found for your assigned village.');
  }

  const { status, note } = req.body;
  complaint.status = status;
  complaint.statusHistory.push({
    status,
    note,
    updatedBy: req.user.id,
    updatedByNameSnapshot: req.user.name,
    updatedByRole: 'officer',
    updatedAt: new Date()
  });

  await complaint.save();

  if (notificationDispatcher?.onComplaintStatusUpdated) {
    await notificationDispatcher.onComplaintStatusUpdated({
      io: req.app?.get?.('io'),
      complaint,
      status,
      note
    });
  }

  return sendSuccess(res, {
    message: 'Complaint status updated successfully.',
    data: {
      complaint: serializeComplaint(complaint, req.user)
    }
  });
}

export async function softDeleteComplaint(req, res) {
  const complaint = await Complaint.findOne({
    _id: req.params.id,
    villageId: req.user.villageId,
    isDeleted: false
  });

  if (!complaint) {
    throw new AppError(404, 'COMPLAINT_NOT_FOUND', 'Complaint not found for your assigned village.');
  }

  const { deletionReason } = req.body;
  complaint.isDeleted = true;
  complaint.deletedBy = req.user.id;
  complaint.deletedByNameSnapshot = req.user.name;
  complaint.deletedAt = new Date();
  complaint.deletionReason = deletionReason;

  await complaint.save();

  if (notificationDispatcher?.onComplaintDeleted) {
    await notificationDispatcher.onComplaintDeleted({
      io: req.app?.get?.('io'),
      complaint,
      deletionReason
    });
  }

  return sendSuccess(res, {
    message: 'Complaint soft-deleted and complainant notified.',
    data: {
      id: String(complaint._id),
      complaintNumber: complaint.complaintNumber,
      isDeleted: true,
      deletedAt: complaint.deletedAt,
      deletionReason: complaint.deletionReason
    }
  });
}
