import { z } from 'zod';
export const integrationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  endpoint: z.string().url().optional().or(z.literal('')),
  status: z.enum(['CONNECTED', 'DISCONNECTED', 'ERROR']).default('DISCONNECTED'),
});
