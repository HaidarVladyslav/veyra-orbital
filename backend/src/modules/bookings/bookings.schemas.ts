import { z } from 'zod';
import { REFERENCE_PATTERN } from '../../lib/reference.js';
import { cabinIdSchema } from '../cabins/cabins.schemas.js';
import { missionIdSchema } from '../missions/missions.schemas.js';
import { MAX_GUESTS_PER_BOOKING, MIN_DATE_OF_BIRTH, SPECIAL_REQUESTS_MAX_LENGTH } from './bookings.policy.js';

/*
 * One schema per step of the booking form, composed into the full request.
 * Each step can be validated on its own; the final submission validates them all.
 */

const personName = z
  .string()
  .trim()
  .min(1, 'Required')
  .max(60, 'Must be at most 60 characters')
  .regex(/^[\p{L}\p{M}' .-]+$/u, 'Only letters, spaces, apostrophes, dots and hyphens are allowed');

export const guestSchema = z.object({
  firstName: personName,
  lastName: personName,
  dateOfBirth: z.iso
    .date('Use the format YYYY-MM-DD')
    .refine((d) => d >= MIN_DATE_OF_BIRTH, 'Enter a valid date of birth'),
  nationality: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, 'Use a 2-letter ISO country code, e.g. US'),
});

export const contactSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s().-]/g, ''))
    .pipe(z.string().regex(/^\+[1-9]\d{6,14}$/, 'Use international format, e.g. +14155550123')),
});

const guestKey = (g: z.output<typeof guestSchema>) =>
  `${g.firstName.toLowerCase()}|${g.lastName.toLowerCase()}|${g.dateOfBirth}`;

export const guestsSchema = z
  .array(guestSchema)
  .min(1, 'At least one guest is required')
  .max(MAX_GUESTS_PER_BOOKING, `At most ${MAX_GUESTS_PER_BOOKING} guests per booking`)
  .superRefine((guests, ctx) => {
    const seen = new Set<string>();
    guests.forEach((guest, index) => {
      const key = guestKey(guest);
      if (seen.has(key)) {
        ctx.addIssue({ code: 'custom', message: 'This guest is listed more than once', path: [index] });
      }
      seen.add(key);
    });
  });

/** Step 1 — mission date. */
export const missionStepSchema = z.object({ missionId: missionIdSchema });

/** Step 2 — cabin. */
export const cabinStepSchema = z.object({ cabinId: cabinIdSchema });

/** Step 3 — guest details. The first guest is the lead guest. */
export const guestDetailsStepSchema = z.object({
  contact: contactSchema,
  guests: guestsSchema,
  specialRequests: z
    .string()
    .trim()
    .max(SPECIAL_REQUESTS_MAX_LENGTH, `Must be at most ${SPECIAL_REQUESTS_MAX_LENGTH} characters`)
    .nullish()
    .transform((v) => v || null),
});

/** Step 4 — confirmation: the full booking request (used for quote and submit). */
export const bookingRequestSchema = z.object({
  ...missionStepSchema.shape,
  ...cabinStepSchema.shape,
  ...guestDetailsStepSchema.shape,
});

export const bookingReferenceSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(REFERENCE_PATTERN, 'Invalid booking reference');

export type GuestInput = z.output<typeof guestSchema>;
export type ContactInput = z.output<typeof contactSchema>;
export type BookingRequest = z.output<typeof bookingRequestSchema>;
