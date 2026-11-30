import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Database } from '../../db/database.js';
import { createTestApp } from '../../test/app.js';
import { createTestDatabase, resetDatabase } from '../../test/db.js';
import { seedScenario } from '../../test/fixtures.js';

describe('missions routes', () => {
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

  describe('GET /api/missions', () => {
    it('lists bookable missions', async () => {
      const res = await request(app).get('/api/missions').expect(200);
      expect(res.body.data.map((m: { id: string }) => m.id)).toEqual(['aurora']);
      expect(res.body.data[0]).toMatchObject({ launchDate: '2027-03-01', bookable: true, cabinsAvailable: 4 });
    });

    it('filters by date range', async () => {
      const res = await request(app).get('/api/missions?from=2027-04-01&to=2027-12-31').expect(200);
      expect(res.body.data).toEqual([]);
    });

    it.each([
      ['from=not-a-date', 'from'],
      ['from=2027-05-01&to=2027-04-01', 'to'],
    ])('rejects invalid query %s', async (query, field) => {
      const res = await request(app).get(`/api/missions?${query}`).expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details[0].path).toEqual([field]);
    });
  });

  describe('GET /api/missions/:missionId', () => {
    it('returns the mission', async () => {
      const res = await request(app).get('/api/missions/late').expect(200);
      expect(res.body.data).toMatchObject({ id: 'late', bookable: false });
    });

    it('returns 404 for unknown missions', async () => {
      const res = await request(app).get('/api/missions/nope').expect(404);
      expect(res.body.error).toEqual({ code: 'NOT_FOUND', message: 'Mission "nope" was not found' });
    });
  });

  describe('GET /api/missions/:missionId/cabins', () => {
    it('lists cabins with availability for the party size', async () => {
      const res = await request(app).get('/api/missions/aurora/cabins?guests=2').expect(200);
      expect(res.body.data.map((c: { id: string; available: boolean }) => [c.id, c.available])).toEqual([
        ['pod', false],
        ['suite', true],
        ['family', true],
      ]);
    });

    it.each(['0', '9', 'two'])('rejects guests=%s', async (guests) => {
      await request(app).get(`/api/missions/aurora/cabins?guests=${guests}`).expect(400);
    });

    it('returns 404 for unknown missions', async () => {
      await request(app).get('/api/missions/nope/cabins').expect(404);
    });
  });
});
