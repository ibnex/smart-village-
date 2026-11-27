import { Router } from 'express';
import * as projectController from '../controllers/project.controller.js';
import { requireApprovedOfficer, requireAuth, requireVillageScopedUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { mongoIdParamSchema } from '../validators/admin.validator.js';
import {
  createProjectSchema,
  listProjectsQuerySchema,
  updateProjectProgressSchema,
  updateProjectSchema
} from '../validators/project.validator.js';

const router = Router();

router.use(requireAuth);

// Citizens and Approved Officers can view projects strictly within their own village
router.get(
  '/',
  requireVillageScopedUser,
  validate({ query: listProjectsQuerySchema }),
  asyncHandler(projectController.listProjects)
);

router.get(
  '/:id',
  requireVillageScopedUser,
  validate({ params: mongoIdParamSchema }),
  asyncHandler(projectController.getProjectById)
);

// Only Approved Village Officers can create, edit, and update projects
router.post(
  '/',
  requireApprovedOfficer,
  validate({ body: createProjectSchema }),
  asyncHandler(projectController.createProject)
);

router.patch(
  '/:id',
  requireApprovedOfficer,
  validate({ params: mongoIdParamSchema, body: updateProjectSchema }),
  asyncHandler(projectController.updateProject)
);

router.patch(
  '/:id/progress',
  requireApprovedOfficer,
  validate({ params: mongoIdParamSchema, body: updateProjectProgressSchema }),
  asyncHandler(projectController.updateProjectProgress)
);

export default router;
