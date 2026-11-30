import { z } from 'zod'
import { ageOn } from './dates'

/*
 * Client-side rules for the guest details step. They mirror the backend so users get
 * instant feedback; the backend stays the source of truth and re-validates everything.
 */

export const MIN_GUEST_AGE = 18
export const SPECIAL_REQUESTS_MAX_LENGTH = 500

const NAME_PATTERN = /^[\p{L}\p{M}' .-]+$/u
const PHONE_PATTERN = /^\+[1-9]\d{6,14}$/

export const normalizePhone = (phone: string) => phone.trim().replace(/[\s().-]/g, '')

const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, { message: `${label} is required`, abort: true })
    .max(60, `${label} must be at most 60 characters`)
    .regex(NAME_PATTERN, 'Use letters, spaces, apostrophes or hyphens')

/** `launchDate` lets us check the minimum age on launch day before calling the server. */
export function createGuestDetailsSchema(launchDate?: string) {
  const guest = z.object({
    firstName: personName('First name'),
    lastName: personName('Last name'),
    dateOfBirth: z
      .string()
      .min(1, 'Date of birth is required')
      .pipe(z.iso.date('Enter a valid date'))
      .refine((d) => d >= '1900-01-01', 'Enter a valid date of birth')
      .refine(
        (d) => !launchDate || ageOn(d, launchDate) >= MIN_GUEST_AGE,
        `Guests must be at least ${MIN_GUEST_AGE} on launch day`,
      ),
    nationality: z.string().regex(/^[A-Z]{2}$/, 'Select a nationality'),
  })

  return z.object({
    contact: z.object({
      email: z.string().trim().min(1, 'Email is required').pipe(z.email('Enter a valid email address')),
      phone: z
        .string()
        .min(1, { message: 'Phone is required', abort: true })
        .refine((p) => PHONE_PATTERN.test(normalizePhone(p)), 'Use international format, e.g. +1 415 555 0123'),
    }),
    guests: z
      .array(guest)
      .min(1)
      .superRefine((guests, ctx) => {
        const seen = new Set<string>()
        guests.forEach((g, i) => {
          const key = `${g.firstName.trim().toLowerCase()}|${g.lastName.trim().toLowerCase()}|${g.dateOfBirth}`
          if (g.firstName && g.dateOfBirth && seen.has(key)) {
            ctx.addIssue({ code: 'custom', message: 'This guest is listed twice', path: [i, 'firstName'] })
          }
          seen.add(key)
        })
      }),
    specialRequests: z
      .string()
      .max(SPECIAL_REQUESTS_MAX_LENGTH, `Must be at most ${SPECIAL_REQUESTS_MAX_LENGTH} characters`),
  })
}
