import { z } from 'zod';
import { MAX_GUESTS_PER_BOOKING } from '../bookings/bookings.policy.js';

export const cabinIdSchema = z.string().trim().min(1).max(64);

export const listCabinsQuerySchema = z.object({
  /** Optional party size, used to flag cabins that are too small. */
  guests: z.coerce.number().int().min(1).max(MAX_GUESTS_PER_BOOKING).optional(),
});

export type ListCabinsQuery = z.infer<typeof listCabinsQuerySchema>;
