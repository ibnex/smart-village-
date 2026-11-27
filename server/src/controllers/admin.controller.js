import { User } from '../models/User.js';
import { locationDirectoryService } from '../services/locationDirectory.service.js';
import { AppError } from '../utils/AppError.js';
import { OFFICER_ACCOUNT_STATUSES, ROLES } from '../utils/enums.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function listOfficerRequests(req, res) {
  const filter = { role: ROLES.OFFICER };
  if (req.query.status) {
    filter.accountStatus = req.query.status;
  }

  const [applications, approvedOfficers] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }),
    User.find({
      role: ROLES.OFFICER,
      accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
      villageId: { $ne: null }
    })
      .select('_id name phone villageId')
      .lean()
  ]);

  const approvedByVillage = new Map(approvedOfficers.map((o) => [o.villageId, o]));

  const records = await Promise.all(
    applications.map(async (app) => {
      const profile = app.toSafeProfile();
      const occupant = approvedByVillage.get(app.requestedVillageId);
      const conflict =
        occupant && String(occupant._id) !== String(app._id)
          ? { id: String(occupant._id), name: occupant.name, phone: occupant.phone }
          : null;
      const requestedVillage = app.requestedVillageId
        ? await locationDirectoryService.getVillageByCode(app.requestedVillageId).catch(() => null)
        : null;
      return {
        ...profile,
        requestedVillage,
        existingApprovedOfficer: conflict
      };
    })
  );

  return sendSuccess(res, {
    data: { requests: records }
  });
}

export async function getOfficerRequestById(req, res) {
  const application = await User.findOne({ _id: req.params.id, role: ROLES.OFFICER });
  if (!application) {
    throw new AppError(404, 'OFFICER_REQUEST_NOT_FOUND', 'Officer application not found.');
  }

  const [occupant, requestedVillage] = await Promise.all([
    application.requestedVillageId
      ? User.findOne({
          _id: { $ne: application._id },
          role: ROLES.OFFICER,
          accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
          villageId: application.requestedVillageId
        })
          .select('_id name phone')
          .lean()
      : null,
    application.requestedVillageId
      ? locationDirectoryService.getVillageByCode(application.requestedVillageId).catch(() => null)
      : null
  ]);

  return sendSuccess(res, {
    data: {
      request: {
        ...application.toSafeProfile(),
        requestedVillage,
        existingApprovedOfficer: occupant
          ? { id: String(occupant._id), name: occupant.name, phone: occupant.phone }
          : null
      }
    }
  });
}

export async function approveOfficerRequest(req, res) {
  const application = await User.findOne({ _id: req.params.id, role: ROLES.OFFICER });
  if (!application) {
    throw new AppError(404, 'OFFICER_REQUEST_NOT_FOUND', 'Officer application not found.');
  }

  if (application.accountStatus !== OFFICER_ACCOUNT_STATUSES.PENDING) {
    throw new AppError(
      400,
      'INVALID_STATUS_TRANSITION',
      `Only pending applications can be approved (current status: ${application.accountStatus}).`
    );
  }

  if (!application.requestedVillageId) {
    throw new AppError(400, 'MISSING_VILLAGE', 'Applicant has no requested village assigned.');
  }

  // Pre-check before atomic update; final concurrency guarantee is enforced by the partial unique index
  const existingApproved = await User.findOne({
    _id: { $ne: application._id },
    role: ROLES.OFFICER,
    accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
    villageId: application.requestedVillageId
  }).lean();

  if (existingApproved) {
    throw new AppError(
      409,
      'VILLAGE_ALREADY_HAS_OFFICER',
      `Village ${application.requestedVillageId} already has an approved Village Officer.`
    );
  }

  try {
    application.accountStatus = OFFICER_ACCOUNT_STATUSES.APPROVED;
    application.villageId = application.requestedVillageId;
    application.rejectionReason = '';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    await application.save();
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError(
        409,
        'VILLAGE_ALREADY_HAS_OFFICER',
        `Village ${application.requestedVillageId} already has an approved Village Officer.`
      );
    }
    throw err;
  }

  return sendSuccess(res, {
    message: 'Village Officer approved successfully.',
    data: { officer: application.toSafeProfile() }
  });
}

export async function rejectOfficerRequest(req, res) {
  const application = await User.findOne({ _id: req.params.id, role: ROLES.OFFICER });
  if (!application) {
    throw new AppError(404, 'OFFICER_REQUEST_NOT_FOUND', 'Officer application not found.');
  }

  if (application.accountStatus !== OFFICER_ACCOUNT_STATUSES.PENDING) {
    throw new AppError(
      400,
      'INVALID_STATUS_TRANSITION',
      `Only pending applications can be rejected (current status: ${application.accountStatus}).`
    );
  }

  application.accountStatus = OFFICER_ACCOUNT_STATUSES.REJECTED;
  application.villageId = null;
  application.rejectionReason = req.body.rejectionReason;
  application.reviewedBy = req.user.id;
  application.reviewedAt = new Date();
  await application.save();

  return sendSuccess(res, {
    message: 'Village Officer application rejected.',
    data: { officer: application.toSafeProfile() }
  });
}
