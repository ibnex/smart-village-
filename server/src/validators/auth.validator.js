import { z } from 'zod';
import { LANGUAGES, ROLES } from '../utils/enums.js';
import { isValidIndianPhone, normalizeIndianPhone } from '../utils/phone.js';

const phoneSchema = z
  .string()
  .trim()
  .transform((val) => normalizeIndianPhone(val))
  .refine((val) => isValidIndianPhone(val), {
    message: 'Enter a valid 10-digit Indian mobile number.'
  });

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password must not exceed 128 characters.');

const villageCodeSchema = z
  .string()
  .trim()
  .min(1, 'Official LGD village code is required.')
  .max(20, 'Invalid village code.');

export const registerCitizenSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    villageCode: villageCodeSchema,
    preferredLanguage: z.enum(LANGUAGES).default('en')
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.'
  });

export const registerOfficerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string().optional(),
    requestedVillageCode: villageCodeSchema,
    preferredLanguage: z.enum(LANGUAGES).default('en')
  })
  .refine((d) => d.confirmPassword === undefined || d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.'
  });

export const officerReapplySchema = z.object({
  requestedVillageCode: villageCodeSchema
});

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'Password is required.').max(128),
  expectedRole: z.enum([ROLES.CITIZEN, ROLES.OFFICER, ROLES.SUPER_ADMIN]).optional()
});

export const updateLanguageSchema = z.object({
  preferredLanguage: z.enum(LANGUAGES)
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.').max(128),
    newPassword: passwordSchema,
    confirmNewPassword: z.string()
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'New passwords do not match.'
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password.'
  });
