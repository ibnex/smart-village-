import { Router } from 'express';
import * as complaintController from '../controllers/complaint.controller.js';
import {
  requireApprovedOfficer,
  requireAuth,
  requireRole,
  requireVillageScopedUser
} from '../middleware/auth.js';
import { handleOptionalComplaintPhoto } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ROLES } from '../utils/enums.js';
import { mongoIdParamSchema } from '../validators/admin.validator.js';
import {
  createComplaintSchema,
  listMyComplaintsQuerySchema,
  listOfficerComplaintsQuerySchema,
  listPublicComplaintsQuerySchema,
  softDeleteComplaintSchema,
  updateComplaintStatusSchema
} from '../validators/complaint.validator.js';

const router = Router();

router.use(requireAuth);

// Citizen-only submission & personal/public feeds
router.post(
  '/',
  requireRole(ROLES.CITIZEN),
  handleOptionalComplaintPhoto,
  validate({ body: createComplaintSchema }),
  asyncHandler(complaintController.createComplaint)
);

router.get(
  '/public',
  requireRole(ROLES.CITIZEN),
  validate({ query: listPublicComplaintsQuerySchema }),
  asyncHandler(complaintController.listPublicVillageComplaints)
);

router.get(
  '/mine',
  requireRole(ROLES.CITIZEN),
  validate({ query: listMyComplaintsQuerySchema }),
  asyncHandler(complaintController.listMyComplaints)
);

// Approved Officer complaint management
router.get(
  '/manage',
  requireApprovedOfficer,
  validate({ query: listOfficerComplaintsQuerySchema }),
  asyncHandler(complaintController.listOfficerComplaints)
);

// Shared detail & authorized photo URL (strictly enforcing village + private ownership checks)
router.get(
  '/:id',
  requireVillageScopedUser,
  validate({ params: mongoIdParamSchema }),
  asyncHandler(complaintController.getComplaintById)
);

router.get(
  '/:id/photo-url',
  requireVillageScopedUser,
  validate({ params: mongoIdParamSchema }),
  asyncHandler(complaintController.getComplaintPhotoUrl)
);

// Officer-only status updates & mandatory-reason soft deletion (Citizens can NEVER edit or delete)
router.patch(
  '/:id/status',
  requireApprovedOfficer,
  validate({ params: mongoIdParamSchema, body: updateComplaintStatusSchema }),
  asyncHandler(complaintController.updateComplaintStatus)
);

router.delete(
  '/:id',
  requireApprovedOfficer,
  validate({ params: mongoIdParamSchema, body: softDeleteComplaintSchema }),
  asyncHandler(complaintController.softDeleteComplaint)
);

export default router;
