import { describe, expect, it } from 'vitest';
import { adultGuest, bookingBody } from '../../test/fixtures.js';
import { MAX_GUESTS_PER_BOOKING } from './bookings.policy.js';
import {
  bookingReferenceSchema,
  bookingRequestSchema,
  cabinStepSchema,
  contactSchema,
  guestDetailsStepSchema,
  guestSchema,
  missionStepSchema,
} from './bookings.schemas.js';

const issuesOf = (result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((i) => i.path.join('.')) ?? [];

describe('booking step schemas', () => {
  describe('step 1 — mission', () => {
    it('requires a non-empty missionId', () => {
      expect(missionStepSchema.safeParse({ missionId: ' aurora ' }).data).toEqual({ missionId: 'aurora' });
      expect(missionStepSchema.safeParse({ missionId: '  ' }).success).toBe(false);
      expect(missionStepSchema.safeParse({}).success).toBe(false);
    });
  });

  describe('step 2 — cabin', () => {
    it('requires a non-empty cabinId', () => {
      expect(cabinStepSchema.safeParse({ cabinId: 'suite' }).success).toBe(true);
      expect(cabinStepSchema.safeParse({ cabinId: '' }).success).toBe(false);
    });
  });

  describe('step 3 — guest', () => {
    it('accepts and normalises a valid guest', () => {
      expect(guestSchema.parse(adultGuest({ firstName: '  Zoë ', nationality: 'ua' }))).toEqual({
        firstName: 'Zoë',
        lastName: 'Lovelace',
        dateOfBirth: '1990-05-17',
        nationality: 'UA',
      });
    });

    it('accepts names with apostrophes, hyphens and accents', () => {
      expect(guestSchema.safeParse(adultGuest({ lastName: "O'Brien-Šimić" })).success).toBe(true);
    });

    it.each([
      ['firstName', ''],
      ['firstName', 'R2D2'],
      ['lastName', 'x'.repeat(61)],
      ['dateOfBirth', '17/05/1990'],
      ['dateOfBirth', '1990-02-30'],
      ['dateOfBirth', '1899-12-31'],
      ['nationality', 'GBR'],
      ['nationality', '1A'],
    ])('rejects invalid %s %j', (field, value) => {
      const result = guestSchema.safeParse(adultGuest({ [field]: value }));
      expect(result.success).toBe(false);
      expect(issuesOf(result)).toContain(field);
    });
  });

  describe('step 3 — contact', () => {
    it('normalises email and phone', () => {
      expect(contactSchema.parse({ email: ' Ada@Example.COM ', phone: '+1 (415) 555-0123' })).toEqual({
        email: 'ada@example.com',
        phone: '+14155550123',
      });
    });

    it.each([
      [{ email: 'not-an-email', phone: '+14155550123' }, 'email'],
      [{ email: 'a@b.co', phone: '4155550123' }, 'phone'],
      [{ email: 'a@b.co', phone: '+0123456789' }, 'phone'],
      [{ email: 'a@b.co', phone: '+123' }, 'phone'],
    ])('rejects %j', (contact, field) => {
      expect(issuesOf(contactSchema.safeParse(contact))).toContain(field);
    });
  });

  describe('step 3 — guest details', () => {
    const details = (overrides = {}) => {
      const { contact, guests, specialRequests } = bookingBody();
      return { contact, guests, specialRequests, ...overrides };
    };

    it('accepts valid details', () => {
      expect(guestDetailsStepSchema.safeParse(details()).success).toBe(true);
    });

    it('requires at least one guest', () => {
      expect(issuesOf(guestDetailsStepSchema.safeParse(details({ guests: [] })))).toContain('guests');
    });

    it(`allows at most ${MAX_GUESTS_PER_BOOKING} guests`, () => {
      const guests = Array.from({ length: MAX_GUESTS_PER_BOOKING + 1 }, (_, i) =>
        adultGuest({ firstName: `Guest${'abcdefghij'[i]}` }),
      );
      expect(issuesOf(guestDetailsStepSchema.safeParse(details({ guests })))).toContain('guests');
    });

    it('flags duplicate guests (case-insensitive)', () => {
      const result = guestDetailsStepSchema.safeParse(
        details({ guests: [adultGuest(), adultGuest({ firstName: 'ADA', lastName: 'lovelace' })] }),
      );
      expect(issuesOf(result)).toEqual(['guests.1']);
    });

    it('normalises empty special requests to null', () => {
      expect(guestDetailsStepSchema.parse(details({ specialRequests: '   ' })).specialRequests).toBeNull();
      expect(guestDetailsStepSchema.parse(details({ specialRequests: undefined })).specialRequests).toBeNull();
      expect(guestDetailsStepSchema.parse(details({ specialRequests: null })).specialRequests).toBeNull();
    });

    it('limits special requests length', () => {
      expect(guestDetailsStepSchema.safeParse(details({ specialRequests: 'x'.repeat(501) })).success).toBe(false);
    });
  });

  describe('step 4 — full request', () => {
    it('combines all steps', () => {
      const parsed = bookingRequestSchema.parse(bookingBody());
      expect(parsed).toMatchObject({ missionId: 'aurora', cabinId: 'suite', contact: { phone: '+442079460958' } });
      expect(parsed.guests).toHaveLength(2);
    });

    it('reports errors from every step at once', () => {
      const result = bookingRequestSchema.safeParse({ missionId: '', cabinId: '', contact: {}, guests: [] });
      expect(issuesOf(result)).toEqual(
        expect.arrayContaining(['missionId', 'cabinId', 'contact.email', 'contact.phone', 'guests']),
      );
    });
  });

  describe('booking reference', () => {
    it('accepts and upper-cases valid references', () => {
      expect(bookingReferenceSchema.parse(' nx-abc234 ')).toBe('NX-ABC234');
    });

    it.each(['NX-ABC23', 'XX-ABC234', 'NX-ABC10O', ''])('rejects %j', (ref) => {
      expect(bookingReferenceSchema.safeParse(ref).success).toBe(false);
    });
  });
});
