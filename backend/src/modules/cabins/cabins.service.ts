import type { Queryable } from '../../db/database.js';
import { NotFoundError } from '../../lib/errors.js';
import type { MissionsService } from '../missions/missions.service.js';
import { CabinsRepository, type MissionCabin } from './cabins.repository.js';
import type { ListCabinsQuery } from './cabins.schemas.js';
import type { CabinOption } from './cabins.types.js';

/** Step 2 — cabin selection for the chosen mission. */
export class CabinsService {
  constructor(
    private readonly db: Queryable,
    private readonly missions: MissionsService,
  ) {}

  async listForMission(missionId: string, query: ListCabinsQuery = {}): Promise<CabinOption[]> {
    const mission = await this.missions.getById(missionId);
    const cabins = await new CabinsRepository(this.db).listForMission(missionId);
    return cabins.map((cabin) => toOption(cabin, mission.bookable, query.guests));
  }

  /** Loads a cabin as offered on a mission; pass `lock` inside a transaction before booking. */
  async getForMission(
    missionId: string,
    cabinId: string,
    { db = this.db, lock = false }: { db?: Queryable; lock?: boolean } = {},
  ): Promise<MissionCabin> {
    const repo = new CabinsRepository(db);
    if (lock && !(await repo.lockInventory(missionId, cabinId))) {
      throw new NotFoundError('Cabin', cabinId);
    }
    const cabin = await repo.findForMission(missionId, cabinId);
    if (!cabin) throw new NotFoundError('Cabin', cabinId);
    return cabin;
  }
}

function toOption(cabin: MissionCabin, missionBookable: boolean, guests?: number): CabinOption {
  const fits = guests === undefined || guests <= cabin.maxGuests;
  return { ...cabin, available: missionBookable && cabin.remaining > 0 && fits };
}
