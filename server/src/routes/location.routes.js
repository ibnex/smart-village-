import { Router } from 'express';
import * as locationController from '../controllers/location.controller.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  districtsQuerySchema,
  subdistrictsQuerySchema,
  villageCodeParamSchema,
  villagesQuerySchema
} from '../validators/location.validator.js';

const router = Router();

router.get('/states', asyncHandler(locationController.listStates));
router.get('/districts', validate({ query: districtsQuerySchema }), asyncHandler(locationController.listDistricts));
router.get(
  '/subdistricts',
  validate({ query: subdistrictsQuerySchema }),
  asyncHandler(locationController.listSubdistricts)
);
router.get('/villages', validate({ query: villagesQuerySchema }), asyncHandler(locationController.listVillages));
router.get(
  '/villages/:villageCode',
  validate({ params: villageCodeParamSchema }),
  asyncHandler(locationController.getVillageByCode)
);

export default router;
