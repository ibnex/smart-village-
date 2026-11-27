import { Router } from 'express';
import * as villageController from '../controllers/village.controller.js';
import { requireApprovedOfficer, requireAuth, requireVillageScopedUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createStatCorrectionSchema } from '../validators/village.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/overview', requireVillageScopedUser, asyncHandler(villageController.getVillageOverview));
router.get('/statistics', requireVillageScopedUser, asyncHandler(villageController.getVillageStatistics));

router.get(
  '/statistics/corrections',
  requireApprovedOfficer,
  asyncHandler(villageController.getCorrectionHistory)
);

router.post(
  '/statistics/corrections',
  requireApprovedOfficer,
  validate({ body: createStatCorrectionSchema }),
  asyncHandler(villageController.createStatisticCorrection)
);

export default router;
