import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createServices } from '../../container.js';
import type { Database } from '../../db/database.js';
import { BusinessRuleError, ConflictError, NotFoundError } from '../../lib/errors.js';
import { createTestDatabase, resetDatabase } from '../../test/db.js';
import { adultGuest, bookingBody, fixedClock, seedScenario } from '../../test/fixtures.js';
import { bookingRequestSchema, type BookingRequest } from './bookings.schemas.js';
import type { BookingsService } from './bookings.service.js';

const request = (overrides: Record<string, unknown> = {}): BookingRequest =>
  bookingRequestSchema.parse(bookingBody(overrides));

describe('BookingsService', () => {
  let db: Database;
  let service: BookingsService;
  const generateReference = vi.fn<() => string>();

  beforeAll(async () => {
    db = await createTestDatabase();
    service = createServices({ db, clock: fixedClock, generateReference }).bookings;
  });
  beforeEach(async () => {
    await resetDatabase(db);
    await seedScenario(db);
    let n = 0;
    generateReference.mockReset().mockImplementation(() => `NX-AAAAA${'23456789'[n++ % 8]}`);
  });
  afterAll(() => db.close());

  const countBookings = async () =>
    (await db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM bookings'))[0].count;

  describe('quote', () => {
    it('returns the confirmation summary with pricing', async () => {
      const quote = await service.quote(request());
      expect(quote).toEqual({
        mission: {
          id: 'aurora',
          name: 'Aurora I',
          destination: 'Low Earth Orbit',
          launchDate: '2027-03-01',
          returnDate: '2027-03-04',
        },
        cabin: { id: 'suite', name: 'Panorama Suite' },
        contact: { email: 'ada@example.com', phone: '+442079460958' },
        guests: [
          adultGuest(),
          adultGuest({ firstName: 'Charles', lastName: 'Babbage', dateOfBirth: '1985-12-26' }),
        ],
        specialRequests: 'Vegetarian meals',
        price: {
          currency: 'USD',
          pricePerGuestCents: 150_000_00,
          guestCount: 2,
          subtotalCents: 300_000_00,
          taxRateBps: 800,
          taxesCents: 24_000_00,
          totalCents: 324_000_00,
        },
      });
    });

    it('does not persist anything', async () => {
      await service.quote(request());
      expect(await countBookings()).toBe(0);
    });
  });

  describe('business rules (shared by quote and create)', () => {
    it.each([
      ['unknown mission', { missionId: 'nope' }, NotFoundError, 'NOT_FOUND'],
      ['mission inside the cut-off', { missionId: 'late', cabinId: 'pod', guests: [adultGuest()] }, ConflictError, 'MISSION_NOT_BOOKABLE'],
      ['cancelled mission', { missionId: 'scrubbed', cabinId: 'pod', guests: [adultGuest()] }, ConflictError, 'MISSION_NOT_BOOKABLE'],
      ['cabin not offered on mission', { cabinId: 'penthouse' }, NotFoundError, 'NOT_FOUND'],
    ])('rejects %s', async (_label, overrides, ErrorType, code) => {
      for (const action of [service.quote, service.create]) {
        await expect(action.call(service, request(overrides))).rejects.toMatchObject({ constructor: ErrorType, code });
      }
      expect(await countBookings()).toBe(0);
    });

    it('rejects more guests than the cabin fits', async () => {
      await expect(service.create(request({ cabinId: 'pod' }))).rejects.toMatchObject({
        constructor: BusinessRuleError,
        code: 'CABIN_CAPACITY_EXCEEDED',
        details: [{ path: ['guests'], message: expect.any(String) }],
      });
    });

    it('rejects guests under 18 on launch day, pointing at each offending guest', async () => {
      const guests = [
        adultGuest(),
        adultGuest({ firstName: 'Teen', dateOfBirth: '2009-03-02' }), // 17 on 2027-03-01
        adultGuest({ firstName: 'Kid', dateOfBirth: '2015-01-01' }),
        adultGuest({ firstName: 'Justmade', dateOfBirth: '2009-03-01' }), // turns 18 on launch day
      ];
      await expect(service.quote(request({ cabinId: 'family', guests }))).rejects.toMatchObject({
        constructor: BusinessRuleError,
        code: 'GUEST_UNDERAGE',
        details: [
          { path: ['guests', 1, 'dateOfBirth'], message: expect.any(String) },
          { path: ['guests', 2, 'dateOfBirth'], message: expect.any(String) },
        ],
      });
    });

    it('rejects a sold-out cabin', async () => {
      await service.create(request()); // suite inventory = 1
      await expect(service.create(request())).rejects.toMatchObject({ constructor: ConflictError, code: 'CABIN_SOLD_OUT' });
      await expect(service.quote(request())).rejects.toMatchObject({ code: 'CABIN_SOLD_OUT' });
      expect(await countBookings()).toBe(1);
    });
  });

  describe('create', () => {
    it('persists the booking and its guests and returns it', async () => {
      const booking = await service.create(request());

      expect(booking).toMatchObject({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        reference: 'NX-AAAAA2',
        status: 'confirmed',
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
        mission: { id: 'aurora' },
        cabin: { id: 'suite' },
        price: { totalCents: 324_000_00 },
      });
      expect(booking.guests.map((g) => g.firstName)).toEqual(['Ada', 'Charles']);
      expect(await service.getByReference('NX-AAAAA2')).toEqual(booking);
    });

    it('stores a booking without special requests', async () => {
      const booking = await service.create(request({ specialRequests: undefined }));
      expect(booking.specialRequests).toBeNull();
    });

    it('uses up cabin inventory', async () => {
      await service.create(request({ cabinId: 'pod', guests: [adultGuest()] }));
      const [{ remaining }] = await db.query<{ remaining: number }>(
        `SELECT remaining FROM mission_cabin_availability WHERE mission_id = 'aurora' AND cabin_id = 'pod'`,
      );
      expect(remaining).toBe(1);
    });

    it('regenerates the reference when it collides with an existing one', async () => {
      generateReference.mockReset().mockReturnValueOnce('NX-AAAAAA').mockReturnValueOnce('NX-AAAAAA').mockReturnValueOnce('NX-BBBBBB');
      await service.create(request({ cabinId: 'pod', guests: [adultGuest()] }));
      const second = await service.create(request({ cabinId: 'family' }));
      expect(second.reference).toBe('NX-BBBBBB');
    });

    it('gives up after repeated reference collisions and saves nothing', async () => {
      generateReference.mockReset().mockReturnValue('NX-AAAAAA');
      await service.create(request({ cabinId: 'pod', guests: [adultGuest()] }));
      await expect(service.create(request({ cabinId: 'family' }))).rejects.toThrow(/unique booking reference/);
      expect(await countBookings()).toBe(1);
    });

    it('rolls back the booking if saving a guest fails', async () => {
      // Guest names are validated by the schema; bypass it to force a DB error mid-transaction.
      const bad = { ...request(), guests: [adultGuest(), { ...adultGuest(), nationality: 'TOO-LONG' }] };
      await expect(service.create(bad as BookingRequest)).rejects.toThrow();
      expect(await countBookings()).toBe(0);
    });

    it('never oversells when submissions race for the last cabin', async () => {
      const results = await Promise.allSettled(
        Array.from({ length: 5 }, (_, i) =>
          service.create(request({ cabinId: 'family', contact: { email: `p${i}@example.com`, phone: '+14155550123' } })),
        ),
      );
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
      expect(rejected.map((r) => r.reason.code)).toEqual(Array(4).fill('CABIN_SOLD_OUT'));
    });
  });

  describe('getByReference', () => {
    it('throws NotFoundError for unknown references', async () => {
      await expect(service.getByReference('NX-ZZZZZZ')).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});
