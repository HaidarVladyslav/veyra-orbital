import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Database } from '../../db/database.js';
import { ConflictError, NotFoundError } from '../../lib/errors.js';
import { createTestDatabase, resetDatabase } from '../../test/db.js';
import { fixedClock, insertMission, seedScenario } from '../../test/fixtures.js';
import { MissionsService } from './missions.service.js';

describe('MissionsService', () => {
  let db: Database;
  let service: MissionsService;

  beforeAll(async () => {
    db = await createTestDatabase();
    service = new MissionsService(db, fixedClock);
  });
  beforeEach(async () => {
    await resetDatabase(db);
    await seedScenario(db);
  });
  afterAll(() => db.close());

  describe('listAvailable', () => {
    it('returns only scheduled missions past the booking cut-off', async () => {
      const missions = await service.listAvailable();
      expect(missions.map((m) => m.id)).toEqual(['aurora']);
    });

    it('includes availability and the cheapest available price', async () => {
      const [aurora] = await service.listAvailable();
      expect(aurora).toEqual({
        id: 'aurora',
        name: 'Aurora I',
        destination: 'Low Earth Orbit',
        description: 'Test mission',
        launchDate: '2027-03-01',
        returnDate: '2027-03-04',
        durationDays: 3,
        status: 'scheduled',
        bookable: true,
        cabinsAvailable: 4,
        fromPricePerGuestCents: 100_000_00,
      });
    });

    it('orders by launch date and respects the from/to window', async () => {
      await insertMission(db, { id: 'may', launchDate: '2027-05-01', returnDate: '2027-05-05' });
      await insertMission(db, { id: 'feb', launchDate: '2027-02-01', returnDate: '2027-02-05' });

      expect((await service.listAvailable()).map((m) => m.id)).toEqual(['feb', 'aurora', 'may']);
      expect((await service.listAvailable({ from: '2027-02-15', to: '2027-04-01' })).map((m) => m.id)).toEqual([
        'aurora',
      ]);
    });

    it('never returns missions inside the cut-off even if "from" asks for them', async () => {
      const missions = await service.listAvailable({ from: '2027-01-01', to: '2027-01-31' });
      expect(missions).toEqual([]);
    });

    it('returns an empty list when the window ends before the earliest bookable date', async () => {
      expect(await service.listAvailable({ to: '2027-01-05' })).toEqual([]);
    });

    it('lists far-future departures by default (first flights are years away)', async () => {
      await insertMission(db, { id: 'far', launchDate: '2031-03-14', returnDate: '2031-03-21' });
      expect((await service.listAvailable()).map((m) => m.id)).toContain('far');
      expect((await service.listAvailable({ to: '2030-12-31' })).map((m) => m.id)).not.toContain('far');
    });

    it('reports a mission with no cabins as having no availability', async () => {
      await insertMission(db, { id: 'empty', launchDate: '2027-02-01', returnDate: '2027-02-05' });
      const empty = (await service.listAvailable()).find((m) => m.id === 'empty');
      expect(empty).toMatchObject({ cabinsAvailable: 0, fromPricePerGuestCents: null });
    });
  });

  describe('getById', () => {
    it('returns non-bookable missions flagged as such', async () => {
      expect(await service.getById('late')).toMatchObject({ id: 'late', bookable: false });
      expect(await service.getById('scrubbed')).toMatchObject({ status: 'cancelled', bookable: false });
    });

    it('throws NotFoundError for unknown missions', async () => {
      await expect(service.getById('nope')).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('getBookable', () => {
    it('returns bookable missions', async () => {
      expect(await service.getBookable('aurora')).toMatchObject({ id: 'aurora' });
    });

    it.each(['late', 'scrubbed'])('rejects %s with MISSION_NOT_BOOKABLE', async (id) => {
      await expect(service.getBookable(id)).rejects.toMatchObject({
        constructor: ConflictError,
        code: 'MISSION_NOT_BOOKABLE',
      });
    });
  });
});
