import { afterEach, describe, expect, it } from 'vitest';
import type { Database } from './database.js';
import { migrate, migrations, type Migration } from './migrations/index.js';
import { createPgliteDatabase } from './pglite.js';

describe('migrate', () => {
  let db: Database;
  afterEach(() => db?.close());

  it('applies all migrations to an empty database and records them', async () => {
    db = await createPgliteDatabase();
    expect(await migrate(db)).toEqual(migrations.map((m) => m.version));

    const recorded = await db.query<{ version: number }>('SELECT version FROM schema_migrations ORDER BY version');
    expect(recorded.map((r) => r.version)).toEqual(migrations.map((m) => m.version));

    const tables = await db.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`,
    );
    expect(tables.map((t) => t.table_name)).toEqual(
      expect.arrayContaining(['booking_guests', 'bookings', 'cabins', 'mission_cabin_availability', 'mission_cabins', 'missions']),
    );
  });

  it('is idempotent', async () => {
    db = await createPgliteDatabase();
    await migrate(db);
    expect(await migrate(db)).toEqual([]);
  });

  it('applies only pending migrations, in version order', async () => {
    db = await createPgliteDatabase();
    const extra: Migration[] = [
      { version: 3, name: 'three', up: 'CREATE TABLE t3 (id INT REFERENCES t2(id))' },
      { version: 2, name: 'two', up: 'CREATE TABLE t2 (id INT PRIMARY KEY)' },
    ];
    await migrate(db, migrations);
    expect(await migrate(db, [...migrations, ...extra])).toEqual([2, 3]);
  });

  it('rolls back everything when a migration fails', async () => {
    db = await createPgliteDatabase();
    const broken: Migration[] = [
      { version: 1, name: 'ok', up: 'CREATE TABLE ok_table (id INT)' },
      { version: 2, name: 'broken', up: 'CREATE TABLE nope (' },
    ];
    await expect(migrate(db, broken)).rejects.toThrow();
    const rows = await db.query(`SELECT 1 FROM information_schema.tables WHERE table_name = 'ok_table'`);
    expect(rows).toHaveLength(0);
    expect(await db.query('SELECT * FROM schema_migrations')).toHaveLength(0);
  });

  describe('schema constraints', () => {
    it('rejects a mission that returns before it launches', async () => {
      db = await createPgliteDatabase();
      await migrate(db);
      await expect(
        db.query(
          `INSERT INTO missions (id, name, destination, description, launch_date, return_date)
           VALUES ('x', 'X', 'LEO', 'd', '2027-03-02', '2027-03-01')`,
        ),
      ).rejects.toThrow(/missions_dates_check/);
    });
  });
});
