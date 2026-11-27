import { z } from 'zod';

export const districtsQuerySchema = z.object({
  stateCode: z.string().trim().min(1, 'stateCode query parameter is required.')
});

export const subdistrictsQuerySchema = z.object({
  districtCode: z.string().trim().min(1, 'districtCode query parameter is required.')
});

export const villagesQuerySchema = z.object({
  subdistrictCode: z.string().trim().min(1, 'subdistrictCode query parameter is required.'),
  search: z.string().trim().max(100).optional().default('')
});

export const villageCodeParamSchema = z.object({
  villageCode: z.string().trim().min(1, 'villageCode parameter is required.').max(20)
});
