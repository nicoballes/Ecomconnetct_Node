import { z } from 'zod';
export const createTicketSchema = z.object({
  clientId: z.string().uuid(),
  subject: z.string().trim().min(3).max(180),
  description: z.string().trim().max(5000).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
});
export const replySchema = z.object({ body: z.string().trim().min(1).max(5000) });
export const statusSchema = z.object({ status: z.enum(['OPEN', 'IN_PROGRESS', 'CLOSED']) });
