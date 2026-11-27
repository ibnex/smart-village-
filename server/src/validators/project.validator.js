import { z } from 'zod';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../utils/enums.js';

const isoDateString = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Provide a valid date.' });

export const listProjectsQuerySchema = z.object({
  status: z.enum(PROJECT_STATUSES).optional(),
  category: z.enum(PROJECT_CATEGORIES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const createProjectSchema = z
  .object({
    projectName: z.string().trim().min(3, 'Project name must be at least 3 characters.').max(150),
    category: z.enum(PROJECT_CATEGORIES),
    description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(3000),
    budget: z.coerce.number().min(0, 'Budget must be 0 or greater.').max(10000000000),
    startDate: isoDateString,
    expectedEndDate: isoDateString
  })
  .refine((d) => new Date(d.expectedEndDate) >= new Date(d.startDate), {
    path: ['expectedEndDate'],
    message: 'Expected end date cannot be earlier than start date.'
  });

export const updateProjectSchema = z
  .object({
    projectName: z.string().trim().min(3).max(150).optional(),
    category: z.enum(PROJECT_CATEGORIES).optional(),
    description: z.string().trim().min(10).max(3000).optional(),
    budget: z.coerce.number().min(0).max(10000000000).optional(),
    startDate: isoDateString.optional(),
    expectedEndDate: isoDateString.optional()
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Provide at least one project field to update.'
  });

export const updateProjectProgressSchema = z.object({
  progress: z.coerce
    .number()
    .int('Progress must be an integer between 0 and 100.')
    .min(0, 'Progress must be between 0 and 100.')
    .max(100, 'Progress must be between 0 and 100.'),
  status: z.enum(PROJECT_STATUSES),
  note: z.string().trim().min(5, 'Provide a milestone note (at least 5 characters).').max(1000)
});
