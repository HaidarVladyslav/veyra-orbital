export interface Config {
  port: number;
  nodeEnv: string;
  /** Postgres connection string (Neon / Supabase / Railway). */
  databaseUrl?: string;
  /** Directory for the embedded PGlite database used when DATABASE_URL is not set (local dev only). */
  pgliteDataDir: string;
  /** Allowed CORS origin(s); comma-separated. `*` allows any origin. */
  corsOrigin: string | string[];
  /** Seed demo missions/cabins when the database is empty. */
  seedOnStart: boolean;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const nodeEnv = env.NODE_ENV ?? 'development';
  const databaseUrl = env.DATABASE_URL?.trim() || undefined;

  if (nodeEnv === 'production' && !databaseUrl) {
    throw new Error('DATABASE_URL is required in production');
  }

  const corsOrigins = (env.CORS_ORIGIN ?? '*')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    port: Number(env.PORT) || 3001,
    nodeEnv,
    databaseUrl,
    pgliteDataDir: env.PGLITE_DATA_DIR ?? '.data/pglite',
    corsOrigin: corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins,
    seedOnStart: (env.SEED_ON_START ?? 'true') !== 'false',
  };
}
