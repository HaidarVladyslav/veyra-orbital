/**
 * Calendar-date helpers. All dates are ISO `YYYY-MM-DD` strings interpreted in UTC,
 * which keeps comparisons trivial (lexicographic order === chronological order).
 */

const MS_PER_DAY = 86_400_000;

export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function parseIsoDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

export function addDays(isoDate: string, days: number): string {
  return toIsoDate(new Date(parseIsoDate(isoDate).getTime() + days * MS_PER_DAY));
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseIsoDate(to).getTime() - parseIsoDate(from).getTime()) / MS_PER_DAY);
}

/** Age in full years on `onDate` for someone born on `birthDate`. */
export function ageOn(birthDate: string, onDate: string): number {
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const [y, m, d] = onDate.split('-').map(Number);
  let age = y - by;
  if (m < bm || (m === bm && d < bd)) age -= 1;
  return age;
}
