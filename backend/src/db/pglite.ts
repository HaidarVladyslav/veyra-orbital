import { PGlite, type Transaction } from '@electric-sql/pglite';
import type { Database, Queryable } from './database.js';

function wrap(client: PGlite | Transaction): Queryable {
  return {
    async query<T>(sql: string, params: unknown[] = []) {
      const result = await client.query<T>(sql, params);
      return result.rows;
    },
    async exec(sql: string) {
      await client.exec(sql);
    },
  };
}

/**
 * Embedded Postgres (WASM). Used by the test-suite (in-memory) and for local development
 * when no DATABASE_URL is configured (persisted to `dataDir`).
 */
export async function createPgliteDatabase(dataDir?: string): Promise<Database> {
  const client = await PGlite.create(dataDir);

  return {
    ...wrap(client),
    transaction: (fn) => client.transaction((tx) => fn(wrap(tx))),
    close: () => client.close(),
  };
}
