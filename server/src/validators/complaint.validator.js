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
    areaLocality: z
      .string()
      .trim()
      .min(2, 'Area / Street / Locality is required.')
      .max(200, 'Area / Street / Locality must not exceed 200 characters.'),
    nearbyLandmark: z
      .string()
      .trim()
      .min(2, 'Nearby Landmark is required.')
      .max(200, 'Nearby Landmark must not exceed 200 characters.'),
    additionalDirections: z
      .string()
      .trim()
      .max(500, 'Additional Directions must not exceed 500 characters.')
      .optional()
      .default(''),
    visibility: z.enum(COMPLAINT_VISIBILITIES).default('public')
  })
  .refine((d) => d.category !== 'OTHER' || d.otherCategoryText.length >= 3, {
    path: ['otherCategoryText'],
    message: 'Please specify the complaint category when Other is selected.'
  });

export const listPublicComplaintsQuerySchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  category: z.enum(COMPLAINT_CATEGORIES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const listMyComplaintsQuerySchema = z.object({
  visibility: z.enum(['all', 'public', 'private']).default('all'),
  status: z.enum(COMPLAINT_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const listOfficerComplaintsQuerySchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  category: z.enum(COMPLAINT_CATEGORIES).optional(),
  visibility: z.enum(['all', 'public', 'private']).default('all'),
  q: z.string().trim().max(100).optional(),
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
