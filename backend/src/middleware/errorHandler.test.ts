import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { BusinessRuleError } from '../lib/errors.js';
import { createErrorHandler, notFoundHandler } from './errorHandler.js';

function appThrowing(error: unknown, log = vi.fn()) {
  const app = express();
  app.get('/boom', () => {
    throw error;
  });
  app.use(notFoundHandler);
  app.use(createErrorHandler(log));
  return { app, log };
}

describe('error handling middleware', () => {
  it('serialises AppErrors with their status, code and details', async () => {
    const { app, log } = appThrowing(
      new BusinessRuleError('GUEST_UNDERAGE', 'Too young', [{ path: ['guests', 0], message: 'Under 18' }]),
    );
    const res = await request(app).get('/boom').expect(422);
    expect(res.body).toEqual({
      error: { code: 'GUEST_UNDERAGE', message: 'Too young', details: [{ path: ['guests', 0], message: 'Under 18' }] },
    });
    expect(log).not.toHaveBeenCalled();
  });

  it('hides unexpected errors behind a 500 and logs them', async () => {
    const error = new Error('db password is hunter2');
    const { app, log } = appThrowing(error);
    const res = await request(app).get('/boom').expect(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
    expect(log).toHaveBeenCalledWith(error);
  });

  it('returns 404 for unknown routes', async () => {
    const { app } = appThrowing(new Error());
    const res = await request(app).post('/api/nope').expect(404);
    expect(res.body.error).toEqual({ code: 'ROUTE_NOT_FOUND', message: 'Cannot POST /api/nope' });
  });
});
