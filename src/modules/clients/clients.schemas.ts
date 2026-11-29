import { z } from 'zod';

export const clientSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().email().transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  address: z.string().trim().max(255).optional().or(z.literal('')),
  notes: z.string().trim().max(5000).optional().or(z.literal('')),
});
export const clientUpdateSchema = clientSchema.partial();
