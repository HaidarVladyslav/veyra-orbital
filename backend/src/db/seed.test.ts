import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createServices } from '../container.js';
import { daysBetween } from '../lib/dates.js';
import { createTestDatabase, resetDatabase } from '../test/db.js';
import { fixedClock } from '../test/fixtures.js';
import type { Database } from './database.js';
import { DEPARTURE_COUNT, FIRST_DEPARTURE, reseedDemoData, SEED_CABINS, seedDemoData, seedMissions } from './seed.js';

const count = async (db: Database, table: string) =>
  (await db.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM ${table}`))[0].count;

describe('launch catalogue', () => {
  it('schedules fortnightly seven-night stays from 14 March 2031', () => {
    const missions = seedMissions();
    expect(missions).toHaveLength(DEPARTURE_COUNT);
    expect(missions[0]).toMatchObject({ id: 'vo-01', launchDate: FIRST_DEPARTURE, returnDate: '2031-03-21' });
    expect(missions[0].name).toContain('Inaugural');
    for (const [i, m] of missions.entries()) {
      expect(m.launchDate.startsWith('2031-')).toBe(true);
      expect(daysBetween(m.launchDate, m.returnDate)).toBe(7);
      if (i > 0) expect(daysBetween(missions[i - 1].launchDate, m.launchDate)).toBe(14);
    }
  });

  it('offers twelve suites in three classes', () => {
    expect(SEED_CABINS.map((c) => c.id)).toEqual(['orbit-suite', 'panorama-suite', 'commander-suite']);
    expect(SEED_CABINS.reduce((sum, c) => sum + c.inventory, 0)).toBe(12);
  });
});

describe('seedDemoData', () => {
  let db: Database;
  beforeAll(async () => {
    db = await createTestDatabase();
  });
  beforeEach(() => resetDatabase(db));
  afterAll(() => db.close());

  it('inserts the catalogue, all bookable', async () => {
    expect(await seedDemoData(db)).toBe(true);
    expect(await count(db, 'cabins')).toBe(3);

    const missions = await createServices({ db, clock: fixedClock }).missions.listAvailable();
    expect(missions).toHaveLength(DEPARTURE_COUNT);
    for (const mission of missions) {
      expect(mission).toMatchObject({
        bookable: true,
        destination: 'Veyra Station · Low Earth Orbit',
        durationDays: 7,
        cabinsAvailable: 12,
        fromPricePerGuestCents: 395_000_00,
      });
    }
  });

  it('does nothing when missions already exist', async () => {
    await seedDemoData(db);
    expect(await seedDemoData(db)).toBe(false);
    expect(await count(db, 'missions')).toBe(DEPARTURE_COUNT);
  });
});

describe('reseedDemoData', () => {
  let db: Database;
  beforeAll(async () => {
    db = await createTestDatabase();
  });
  afterAll(() => db.close());

  it('replaces old catalogue data and bookings with the launch catalogue', async () => {
    await resetDatabase(db);
    await seedDemoData(db);
    await db.query(`UPDATE missions SET name = 'Old name' WHERE id = 'vo-01'`);
    await db.query(
      `INSERT INTO bookings (reference, mission_id, cabin_id, guest_count, price_per_guest_cents,
         subtotal_cents, tax_rate_bps, taxes_cents, total_cents, currency, contact_email, contact_phone)
       VALUES ('NX-AAAAAA', 'vo-01', 'orbit-suite', 1, 1, 1, 0, 0, 1, 'USD', 'a@b.co', '+14155550123')`,
    );

    await reseedDemoData(db);

    expect(await count(db, 'bookings')).toBe(0);
    expect(await count(db, 'missions')).toBe(DEPARTURE_COUNT);
    const [{ name }] = await db.query<{ name: string }>(`SELECT name FROM missions WHERE id = 'vo-01'`);
    expect(name).toBe('Flight VO-01 · Inaugural');
  });
});
