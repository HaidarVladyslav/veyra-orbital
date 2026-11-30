import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createServices } from '../container.js';
import { createTestDatabase, resetDatabase } from '../test/db.js';
import { fixedClock, TODAY } from '../test/fixtures.js';
import type { Database } from './database.js';
import { SEED_CABINS, seedDemoData } from './seed.js';

describe('seedDemoData', () => {
  let db: Database;
  beforeAll(async () => {
    db = await createTestDatabase();
  });
  beforeEach(() => resetDatabase(db));
  afterAll(() => db.close());

  it('inserts cabins and upcoming bookable missions', async () => {
    expect(await seedDemoData(db, fixedClock)).toBe(true);

    const cabins = await db.query('SELECT id FROM cabins');
    expect(cabins).toHaveLength(SEED_CABINS.length);

    const missions = await createServices({ db, clock: fixedClock }).missions.listAvailable();
    expect(missions.length).toBeGreaterThan(0);
    for (const mission of missions) {
      expect(mission.launchDate > TODAY).toBe(true);
      expect(mission.bookable).toBe(true);
      expect(mission.cabinsAvailable).toBeGreaterThan(0);
    }
  });

  it('does nothing when missions already exist', async () => {
    await seedDemoData(db, fixedClock);
    const [{ count: before }] = await db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM missions');
    expect(await seedDemoData(db, fixedClock)).toBe(false);
    const [{ count: after }] = await db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM missions');
    expect(after).toBe(before);
  });
});
