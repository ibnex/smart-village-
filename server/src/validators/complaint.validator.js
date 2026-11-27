import { z } from 'zod';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, COMPLAINT_VISIBILITIES } from '../utils/enums.js';

export const createComplaintSchema = z
  .object({
    category: z.enum(COMPLAINT_CATEGORIES),
    otherCategoryText: z.string().trim().max(100).optional().default(''),
    description: z
      .string()
      .trim()
      .min(10, 'Description must be at least 10 characters.')
      .max(2000, 'Description must not exceed 2000 characters.'),
    visibility: z.enum(COMPLAINT_VISIBILITIES).default('public')
  })
  .refine((d) => d.category !== 'OTHER' || d.otherCategoryText.length >= 3, {
    path: ['otherCategoryText'],
    message: 'Please specify the complaint category when Other is selected.'
  });

export const listPublicComplaintsQuerySchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  category: z.enum(COMPLAINT_CATEGORIES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const listMyComplaintsQuerySchema = z.object({
  visibility: z.enum(['all', 'public', 'private']).default('all'),
  status: z.enum(COMPLAINT_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const listOfficerComplaintsQuerySchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  category: z.enum(COMPLAINT_CATEGORIES).optional(),
  visibility: z.enum(['all', 'public', 'private']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const updateComplaintStatusSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES),
  note: z
    .string()
    .trim()
    .min(5, 'Provide a progress description (at least 5 characters).')
    .max(1000)
});

export const softDeleteComplaintSchema = z.object({
  deletionReason: z
    .string()
    .trim()
    .min(8, 'A mandatory deletion reason (at least 8 characters) is required.')
    .max(500)
});
