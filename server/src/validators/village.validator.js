import { z } from 'zod';
import { STATISTIC_FIELDS } from '../utils/enums.js';

export const createStatCorrectionSchema = z.object({
  fieldName: z.enum(STATISTIC_FIELDS),
  correctedValue: z.coerce
    .number()
    .int('Value must be a whole number.')
    .min(0, 'Value must be 0 or greater.')
    .max(10000000, 'Value exceeds reasonable village limits.'),
  correctionReason: z
    .string()
    .trim()
    .min(8, 'Provide a clear official reason (at least 8 characters).')
    .max(500)
});
