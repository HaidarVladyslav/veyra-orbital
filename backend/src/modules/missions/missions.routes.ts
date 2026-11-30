import { Router } from 'express';
import { parse } from '../../lib/validation.js';
import { listCabinsQuerySchema } from '../cabins/cabins.schemas.js';
import type { CabinsService } from '../cabins/cabins.service.js';
import { listMissionsQuerySchema, missionIdSchema } from './missions.schemas.js';
import type { MissionsService } from './missions.service.js';

export function createMissionsRouter(missions: MissionsService, cabins: CabinsService): Router {
  const router = Router();

  // Step 1 — list launch dates open for booking.
  router.get('/', async (req, res) => {
    const query = parse(listMissionsQuerySchema, req.query);
    res.json({ data: await missions.listAvailable(query) });
  });

  router.get('/:missionId', async (req, res) => {
    const id = parse(missionIdSchema, req.params.missionId);
    res.json({ data: await missions.getById(id) });
  });

  // Step 2 — cabins offered on the chosen mission.
  router.get('/:missionId/cabins', async (req, res) => {
    const id = parse(missionIdSchema, req.params.missionId);
    const query = parse(listCabinsQuerySchema, req.query);
    res.json({ data: await cabins.listForMission(id, query) });
  });

  return router;
}
