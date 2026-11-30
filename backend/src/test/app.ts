import type { Express } from 'express';
import { createApp } from '../app.js';
import { createServices } from '../container.js';
import type { Database } from '../db/database.js';
import { fixedClock } from './fixtures.js';

export function createTestApp(db: Database, logError: (error: unknown) => void = () => {}): Express {
  return createApp({ services: createServices({ db, clock: fixedClock }), logError });
}
