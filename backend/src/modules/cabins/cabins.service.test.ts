import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Database } from '../../db/database.js';
import { NotFoundError } from '../../lib/errors.js';
import { createTestDatabase, resetDatabase } from '../../test/db.js';
import { fixedClock, seedScenario } from '../../test/fixtures.js';
import { MissionsService } from '../missions/missions.service.js';
import { CabinsService } from './cabins.service.js';

async function bookCabin(db: Database, missionId: string, cabinId: string, status = 'confirmed') {
  await db.query(
    `INSERT INTO bookings (reference, mission_id, cabin_id, status, guest_count, price_per_guest_cents,
       subtotal_cents, tax_rate_bps, taxes_cents, total_cents, currency, contact_email, contact_phone)
     VALUES ($1, $2, $3, $4, 1, 1, 1, 0, 0, 1, 'USD', 'a@b.co', '+14155550123')`,
    [`NX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, missionId, cabinId, status],
  );
}

describe('CabinsService', () => {
  let db: Database;
  let service: CabinsService;

  beforeAll(async () => {
    db = await createTestDatabase();
    service = new CabinsService(db, new MissionsService(db, fixedClock));
  });
  beforeEach(async () => {
    await resetDatabase(db);
    await seedScenario(db);
  });
  afterAll(() => db.close());

  describe('listForMission', () => {
    it('lists cabins offered on the mission in display order', async () => {
      const cabins = await service.listForMission('aurora');
      expect(cabins.map((c) => c.id)).toEqual(['pod', 'suite', 'family']);
      expect(cabins[1]).toEqual({
        id: 'suite',
        name: 'Panorama Suite',
        description: 'Description of suite',
        maxGuests: 2,
        amenities: ['Window'],
        pricePerGuestCents: 150_000_00,
        remaining: 1,
        available: true,
      });
    });

    it('subtracts confirmed bookings (but not cancelled ones) from remaining', async () => {
      await bookCabin(db, 'aurora', 'pod');
      await bookCabin(db, 'aurora', 'suite');
      await bookCabin(db, 'aurora', 'family', 'cancelled');

      const byId = Object.fromEntries((await service.listForMission('aurora')).map((c) => [c.id, c]));
      expect(byId.pod).toMatchObject({ remaining: 1, available: true });
      expect(byId.suite).toMatchObject({ remaining: 0, available: false });
      expect(byId.family).toMatchObject({ remaining: 1, available: true });
    });

    it('marks cabins too small for the party as unavailable', async () => {
      const cabins = await service.listForMission('aurora', { guests: 3 });
      expect(cabins.map((c) => [c.id, c.available])).toEqual([
        ['pod', false],
        ['suite', false],
        ['family', true],
      ]);
    });

    it('marks every cabin unavailable when the mission is not bookable', async () => {
      const cabins = await service.listForMission('late');
      expect(cabins).toHaveLength(1);
      expect(cabins[0]).toMatchObject({ id: 'pod', remaining: 2, available: false });
    });

    it('throws NotFoundError for unknown missions', async () => {
      await expect(service.listForMission('nope')).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('getForMission', () => {
    it('returns the cabin as offered on the mission', async () => {
      expect(await service.getForMission('aurora', 'family')).toMatchObject({
        id: 'family',
        maxGuests: 4,
        pricePerGuestCents: 200_000_00,
        remaining: 1,
      });
    });

    it('throws NotFoundError when the mission does not offer the cabin', async () => {
      await expect(service.getForMission('late', 'suite')).rejects.toBeInstanceOf(NotFoundError);
      await expect(service.getForMission('late', 'suite', { lock: true })).rejects.toBeInstanceOf(NotFoundError);
    });

    it('can lock the inventory row inside a transaction', async () => {
      const cabin = await db.transaction((tx) => service.getForMission('aurora', 'pod', { db: tx, lock: true }));
      expect(cabin.id).toBe('pod');
    });
  });
});
