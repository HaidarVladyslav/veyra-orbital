import type { Database } from '../db/database.js';
import { migrate } from '../db/migrations/index.js';
import { createPgliteDatabase } from '../db/pglite.js';

/** Fresh in-memory Postgres with the full schema applied. */
export async function createTestDatabase(): Promise<Database> {
  const db = await createPgliteDatabase();
  await migrate(db);
  return db;
}

/** Empties all domain tables between tests (much faster than booting a new database). */
export async function resetDatabase(db: Database): Promise<void> {
  await db.exec('TRUNCATE booking_guests, bookings, mission_cabins, missions, cabins CASCADE');
}
