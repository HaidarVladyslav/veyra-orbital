import type { Config } from '../config.js';
import type { Database } from './database.js';

/** Hosted Postgres (pooled DATABASE_URL) when set; otherwise an embedded PGlite database for local dev. */
export async function connectDatabase(config: Config): Promise<Database> {
  if (config.databaseUrl) {
    const { createPostgresDatabase } = await import('./postgres.js');
    return createPostgresDatabase(config.databaseUrl);
  }
  console.warn(`DATABASE_URL not set — using embedded PGlite at ${config.pgliteDataDir}`);
  const { createPgliteDatabase } = await import('./pglite.js');
  return createPgliteDatabase(config.pgliteDataDir);
}

/**
 * Runs schema work (migrations, seeding) over the direct connection when DATABASE_URL_UNPOOLED is
 * set, as Neon recommends; otherwise reuses the app database. The direct pool is closed afterwards.
 */
export async function withSchemaConnection<T>(
  config: Config,
  appDb: Database,
  fn: (db: Database) => Promise<T>,
): Promise<T> {
  if (!config.databaseUrl || !config.databaseUrlUnpooled) return fn(appDb);
  const { createPostgresDatabase } = await import('./postgres.js');
  const direct = createPostgresDatabase(config.databaseUrlUnpooled, 1);
  try {
    return await fn(direct);
  } finally {
    await direct.close();
  }
}
