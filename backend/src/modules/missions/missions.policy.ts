import { addDays } from '../../lib/dates.js';
import type { Mission } from './missions.types.js';

/** Bookings close this many days before launch (pre-flight training & medicals). */
export const BOOKING_CUTOFF_DAYS = 14;

/** How far ahead the mission calendar shows by default. */
export const DEFAULT_SEARCH_WINDOW_DAYS = 365;

/** Earliest launch date that can still be booked today. */
export function earliestBookableLaunch(today: string): string {
  return addDays(today, BOOKING_CUTOFF_DAYS);
}

export function isMissionBookable(mission: Pick<Mission, 'status' | 'launchDate'>, today: string): boolean {
  return mission.status === 'scheduled' && mission.launchDate >= earliestBookableLaunch(today);
}
