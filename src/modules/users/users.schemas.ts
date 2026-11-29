import { z } from 'zod';
export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8),
  role: z.enum(['ADMIN', 'AGENT', 'VIEWER']).default('AGENT'),
});
export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().email().transform((value) => value.toLowerCase()).optional(),
  role: z.enum(['ADMIN', 'AGENT', 'VIEWER']).optional(),
  active: z.boolean().optional(),
});
