import type { Config } from '../config.js';
import type { Database } from './database.js';

/** Hosted Postgres when DATABASE_URL is set; otherwise an embedded PGlite database for local dev. */
export async function connectDatabase(config: Config): Promise<Database> {
  if (config.databaseUrl) {
    const { createPostgresDatabase } = await import('./postgres.js');
    return createPostgresDatabase(config.databaseUrl);
  }
  console.warn(`DATABASE_URL not set — using embedded PGlite at ${config.pgliteDataDir}`);
  const { createPgliteDatabase } = await import('./pglite.js');
  return createPgliteDatabase(config.pgliteDataDir);
}
