import { describe, expect, it } from 'vitest';
import { BOOKING_CUTOFF_DAYS, earliestBookableLaunch, isMissionBookable } from './missions.policy.js';

describe('missions policy', () => {
  const today = '2027-01-01';

  it(`closes bookings ${BOOKING_CUTOFF_DAYS} days before launch`, () => {
    expect(earliestBookableLaunch(today)).toBe('2027-01-15');
  });

  it.each([
    ['scheduled', '2027-01-15', true],
    ['scheduled', '2027-06-01', true],
    ['scheduled', '2027-01-14', false],
    ['scheduled', '2026-12-01', false],
    ['cancelled', '2027-06-01', false],
    ['completed', '2027-06-01', false],
  ] as const)('%s mission launching %s → bookable=%s', (status, launchDate, expected) => {
    expect(isMissionBookable({ status, launchDate }, today)).toBe(expected);
  });
});
