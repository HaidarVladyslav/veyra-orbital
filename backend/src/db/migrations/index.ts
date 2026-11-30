import type { Database } from '../database.js';
import { initialSchema } from './001_initial_schema.js';

export interface Migration {
  version: number;
  name: string;
  up: string;
}

/** Ordered list of all migrations. Append new ones; never edit an applied migration. */
export const migrations: Migration[] = [initialSchema];

/** Arbitrary constant so concurrent app instances don't run migrations at the same time. */
const MIGRATION_LOCK_ID = 7_243_001;

/**
 * Applies pending migrations in a single transaction (Postgres DDL is transactional,
 * so a failing migration leaves the schema untouched). Returns the versions applied.
 */
export async function migrate(db: Database, list: Migration[] = migrations): Promise<number[]> {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version     INTEGER PRIMARY KEY,
      name        TEXT NOT NULL,
      applied_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  return db.transaction(async (tx) => {
    await tx.query('SELECT pg_advisory_xact_lock($1)', [MIGRATION_LOCK_ID]);

    const rows = await tx.query<{ version: number }>('SELECT version FROM schema_migrations');
    const applied = new Set(rows.map((r) => r.version));
    const pending = [...list].sort((a, b) => a.version - b.version).filter((m) => !applied.has(m.version));

    for (const migration of pending) {
      await tx.exec(migration.up);
      await tx.query('INSERT INTO schema_migrations (version, name) VALUES ($1, $2)', [
        migration.version,
        migration.name,
      ]);
    }
    return pending.map((m) => m.version);
  });
}
