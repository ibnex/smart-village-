import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ROLES } from '../utils/enums.js';
import {
  changePasswordSchema,
  loginSchema,
  officerReapplySchema,
  registerCitizenSchema,
  registerOfficerSchema,
  updateLanguageSchema
} from '../validators/auth.validator.js';

const router = Router();

router.post(
  '/register/citizen',
  authRateLimiter,
  validate({ body: registerCitizenSchema }),
  asyncHandler(authController.registerCitizen)
);

router.post(
  '/register/officer',
  authRateLimiter,
  validate({ body: registerOfficerSchema }),
  asyncHandler(authController.registerOfficer)
);

router.post(
  '/officer/reapply',
  requireAuth,
  requireRole(ROLES.OFFICER),
  validate({ body: officerReapplySchema }),
  asyncHandler(authController.reapplyOfficer)
);

router.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  asyncHandler(authController.login)
);

router.post('/refresh', asyncHandler(authController.refreshAccessToken));
router.post('/logout', asyncHandler(authController.logout));
router.get('/me', requireAuth, asyncHandler(authController.getMe));

router.patch(
  '/me/language',
  requireAuth,
  validate({ body: updateLanguageSchema }),
  asyncHandler(authController.updateMyLanguage)
);

router.patch(
  '/me/password',
  authRateLimiter,
  requireAuth,
  validate({ body: changePasswordSchema }),
  asyncHandler(authController.changeMyPassword)
);

export default router;
