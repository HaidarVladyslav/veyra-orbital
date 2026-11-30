import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

describe('loadConfig', () => {
  it('applies defaults', () => {
    expect(loadConfig({})).toEqual({
      port: 3001,
      nodeEnv: 'development',
      databaseUrl: undefined,
      databaseUrlUnpooled: undefined,
      pgliteDataDir: '.data/pglite',
      corsOrigin: '*',
      seedOnStart: true,
    });
  });

  it('reads values from the environment', () => {
    const config = loadConfig({
      PORT: '8080',
      DATABASE_URL: ' postgres://u:p@host-pooler/db ',
      DATABASE_URL_UNPOOLED: 'postgres://u:p@host/db',
      CORS_ORIGIN: 'https://a.example, https://b.example',
      SEED_ON_START: 'false',
    });
    expect(config.port).toBe(8080);
    expect(config.databaseUrl).toBe('postgres://u:p@host-pooler/db');
    expect(config.databaseUrlUnpooled).toBe('postgres://u:p@host/db');
    expect(config.corsOrigin).toEqual(['https://a.example', 'https://b.example']);
    expect(config.seedOnStart).toBe(false);
  });

  it('requires DATABASE_URL in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/DATABASE_URL/);
    expect(() => loadConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x' })).not.toThrow();
  });
});
