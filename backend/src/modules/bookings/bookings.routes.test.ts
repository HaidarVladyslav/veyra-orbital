import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Database } from '../../db/database.js';
import { REFERENCE_PATTERN } from '../../lib/reference.js';
import { createTestApp } from '../../test/app.js';
import { createTestDatabase, resetDatabase } from '../../test/db.js';
import { adultGuest, bookingBody, seedScenario } from '../../test/fixtures.js';

describe('bookings routes', () => {
  let db: Database;
  let app: Express;

  beforeAll(async () => {
    db = await createTestDatabase();
    app = createTestApp(db);
  });
  beforeEach(async () => {
    await resetDatabase(db);
    await seedScenario(db);
  });
  afterAll(() => db.close());

  it('supports the full flow: mission date → cabin → guest details → confirmation', async () => {
    // 1. Mission date
    const missions = await request(app).get('/api/missions').expect(200);
    const missionId = missions.body.data[0].id;

    // 2. Cabin
    const cabins = await request(app).get(`/api/missions/${missionId}/cabins?guests=2`).expect(200);
    const cabinId = cabins.body.data.find((c: { available: boolean }) => c.available).id;

    // 3. Guest details
    const { contact, guests, specialRequests } = bookingBody();
    await request(app).post('/api/bookings/validate/guest-details').send({ contact, guests, specialRequests }).expect(200);

    // 4. Confirmation: quote, then submit
    const body = { missionId, cabinId, contact, guests, specialRequests };
    const quote = await request(app).post('/api/bookings/quote').send(body).expect(200);
    expect(quote.body.data.price.totalCents).toBeGreaterThan(0);

    const created = await request(app).post('/api/bookings').send(body).expect(201);
    const booking = created.body.data;
    expect(booking.reference).toMatch(REFERENCE_PATTERN);
    expect(booking).toMatchObject({ status: 'confirmed', price: quote.body.data.price, guests: quote.body.data.guests });
    expect(created.headers.location).toBe(`/api/bookings/${booking.reference}`);

    // Confirmation page can be reloaded by reference (case-insensitive).
    const fetched = await request(app).get(`/api/bookings/${booking.reference.toLowerCase()}`).expect(200);
    expect(fetched.body.data).toEqual(booking);

    // Availability reflects the booking.
    const after = await request(app).get(`/api/missions/${missionId}/cabins`).expect(200);
    expect(after.body.data.find((c: { id: string }) => c.id === cabinId).remaining).toBe(0);
  });

  describe('POST /api/bookings/validate/guest-details', () => {
    it('returns field-level errors', async () => {
      const res = await request(app)
        .post('/api/bookings/validate/guest-details')
        .send({ contact: { email: 'bad', phone: '+14155550123' }, guests: [adultGuest({ nationality: 'GBR' })] })
        .expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details.map((d: { path: unknown[] }) => d.path)).toEqual([
        ['contact', 'email'],
        ['guests', 0, 'nationality'],
      ]);
    });
  });

  describe('POST /api/bookings/quote', () => {
    it('does not save anything', async () => {
      await request(app).post('/api/bookings/quote').send(bookingBody()).expect(200);
      const [{ count }] = await db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM bookings');
      expect(count).toBe(0);
    });
  });

  describe('POST /api/bookings', () => {
    it.each([
      ['an invalid body', bookingBody({ guests: [] }), 400, 'VALIDATION_ERROR'],
      ['an unknown mission', bookingBody({ missionId: 'nope' }), 404, 'NOT_FOUND'],
      ['a closed mission', bookingBody({ missionId: 'late', cabinId: 'pod', guests: [adultGuest()] }), 409, 'MISSION_NOT_BOOKABLE'],
      ['too many guests for the cabin', bookingBody({ cabinId: 'pod' }), 422, 'CABIN_CAPACITY_EXCEEDED'],
      [
        'an underage guest',
        bookingBody({ guests: [adultGuest({ dateOfBirth: '2010-01-01' })] }),
        422,
        'GUEST_UNDERAGE',
      ],
    ])('rejects %s', async (_label, body, status, code) => {
      const res = await request(app).post('/api/bookings').send(body).expect(status);
      expect(res.body.error.code).toBe(code);
    });

    it('returns 409 when the cabin sells out', async () => {
      await request(app).post('/api/bookings').send(bookingBody()).expect(201);
      const res = await request(app).post('/api/bookings').send(bookingBody()).expect(409);
      expect(res.body.error.code).toBe('CABIN_SOLD_OUT');
    });

    it('returns 400 for malformed JSON', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Content-Type', 'application/json')
        .send('{"missionId":')
        .expect(400);
      expect(res.body.error.code).toBe('INVALID_JSON');
    });

    it('returns 413 for oversized bodies', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .send(bookingBody({ specialRequests: 'x'.repeat(60_000) }))
        .expect(413);
      expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    });
  });

  describe('GET /api/bookings/:reference', () => {
    it('returns 400 for a malformed reference', async () => {
      await request(app).get('/api/bookings/not-a-ref').expect(400);
    });

    it('returns 404 for an unknown reference', async () => {
      await request(app).get('/api/bookings/NX-ZZZZZZ').expect(404);
    });
  });
});
