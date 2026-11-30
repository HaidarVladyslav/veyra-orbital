/** Business rules for bookings, kept in one place so they're easy to find and test. */

export const MAX_GUESTS_PER_BOOKING = 8;

/** Every guest must be at least this old on launch day. */
export const MIN_GUEST_AGE = 18;

/** Earliest accepted date of birth (rejects obvious typos such as 0199-01-01). */
export const MIN_DATE_OF_BIRTH = '1900-01-01';

export const CURRENCY = 'USD';

/** Launch & spaceport tax in basis points (1 bp = 0.01%). */
export const TAX_RATE_BPS = 800;

export const SPECIAL_REQUESTS_MAX_LENGTH = 500;
