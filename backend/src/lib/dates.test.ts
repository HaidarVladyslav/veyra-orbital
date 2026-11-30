import { describe, expect, it } from 'vitest';
import { addDays, ageOn, daysBetween, parseIsoDate, toIsoDate } from './dates.js';

describe('dates', () => {
  it('formats a Date as an ISO calendar date in UTC', () => {
    expect(toIsoDate(new Date('2027-01-01T23:59:59.999Z'))).toBe('2027-01-01');
  });

  it('parses an ISO date as UTC midnight', () => {
    expect(parseIsoDate('2027-06-15').toISOString()).toBe('2027-06-15T00:00:00.000Z');
  });

  describe('addDays', () => {
    it.each([
      ['2027-01-01', 14, '2027-01-15'],
      ['2027-12-25', 10, '2028-01-04'],
      ['2028-02-28', 1, '2028-02-29'],
      ['2027-03-01', -1, '2027-02-28'],
      ['2027-03-01', 0, '2027-03-01'],
    ])('%s + %i days = %s', (date, days, expected) => {
      expect(addDays(date, days)).toBe(expected);
    });
  });

  it('counts days between two dates', () => {
    expect(daysBetween('2027-03-01', '2027-03-08')).toBe(7);
    expect(daysBetween('2027-03-08', '2027-03-01')).toBe(-7);
  });

  describe('ageOn', () => {
    it('counts a birthday on the day itself', () => {
      expect(ageOn('2009-03-01', '2027-03-01')).toBe(18);
    });

    it('does not count a birthday that has not happened yet', () => {
      expect(ageOn('2009-03-02', '2027-03-01')).toBe(17);
      expect(ageOn('2009-04-01', '2027-03-01')).toBe(17);
    });

    it('handles leap-day birthdays', () => {
      expect(ageOn('2008-02-29', '2026-02-28')).toBe(17);
      expect(ageOn('2008-02-29', '2026-03-01')).toBe(18);
    });

    it('returns a negative age for future dates of birth', () => {
      expect(ageOn('2030-01-01', '2027-01-01')).toBeLessThan(0);
    });
  });
});
