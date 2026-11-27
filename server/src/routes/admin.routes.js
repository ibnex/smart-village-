import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ROLES } from '../utils/enums.js';
import {
  listOfficerRequestsQuerySchema,
  mongoIdParamSchema,
  rejectOfficerSchema
} from '../validators/admin.validator.js';

const router = Router();

// Super Admin strictly manages Village Officer onboarding ONLY.
router.use(requireAuth, requireRole(ROLES.SUPER_ADMIN));

router.get(
  '/officer-requests',
  validate({ query: listOfficerRequestsQuerySchema }),
  asyncHandler(adminController.listOfficerRequests)
);

router.get(
  '/officer-requests/:id',
  validate({ params: mongoIdParamSchema }),
  asyncHandler(adminController.getOfficerRequestById)
);

router.post(
  '/officer-requests/:id/approve',
  validate({ params: mongoIdParamSchema }),
  asyncHandler(adminController.approveOfficerRequest)
);

router.post(
  '/officer-requests/:id/reject',
  validate({ params: mongoIdParamSchema, body: rejectOfficerSchema }),
  asyncHandler(adminController.rejectOfficerRequest)
);

export default router;
