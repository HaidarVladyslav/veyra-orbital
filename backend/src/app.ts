import cors from 'cors';
import express, { type Express } from 'express';
import type { Services } from './container.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createBookingsRouter } from './modules/bookings/bookings.routes.js';
import { createMissionsRouter } from './modules/missions/missions.routes.js';

export interface AppOptions {
  services: Services;
  corsOrigin?: string | string[];
  logError?: (error: unknown) => void;
}

export function createApp({ services, corsOrigin = '*', logError }: AppOptions): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/missions', createMissionsRouter(services.missions, services.cabins));
  app.use('/api/bookings', createBookingsRouter(services.bookings));

  app.use(notFoundHandler);
  app.use(createErrorHandler(logError));

  return app;
}
