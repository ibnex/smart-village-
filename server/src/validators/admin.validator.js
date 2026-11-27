import { z } from 'zod';
import { OFFICER_ACCOUNT_STATUSES } from '../utils/enums.js';

export const listOfficerRequestsQuerySchema = z.object({
  status: z.enum(Object.values(OFFICER_ACCOUNT_STATUSES)).optional()
});

export const rejectOfficerSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(6, 'Provide a rejection reason (at least 6 characters).')
    .max(500)
});

export const mongoIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid resource ID.')
});
