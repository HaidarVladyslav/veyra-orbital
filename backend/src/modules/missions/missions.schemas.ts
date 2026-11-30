import { z } from 'zod';

export const missionIdSchema = z.string().trim().min(1).max(64);

export const listMissionsQuerySchema = z
  .object({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: '"from" must be on or before "to"',
    path: ['to'],
  });

export type ListMissionsQuery = z.infer<typeof listMissionsQuerySchema>;
