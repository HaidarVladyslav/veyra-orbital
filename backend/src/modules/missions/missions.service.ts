import type { Queryable } from '../../db/database.js';
import { addDays, toIsoDate, type Clock } from '../../lib/dates.js';
import { ConflictError, NotFoundError } from '../../lib/errors.js';
import { DEFAULT_SEARCH_WINDOW_DAYS, earliestBookableLaunch, isMissionBookable } from './missions.policy.js';
import { MissionsRepository, type MissionWithAvailability } from './missions.repository.js';
import type { ListMissionsQuery } from './missions.schemas.js';
import type { MissionSummary } from './missions.types.js';

/** Step 1 — mission date selection. */
export class MissionsService {
  constructor(
    private readonly db: Queryable,
    private readonly clock: Clock,
  ) {}

  private today(): string {
    return toIsoDate(this.clock());
  }

  /** Bookable missions launching within the requested window (defaults to the next year). */
  async listAvailable(query: ListMissionsQuery = {}): Promise<MissionSummary[]> {
    const today = this.today();
    const earliest = earliestBookableLaunch(today);
    const from = query.from && query.from > earliest ? query.from : earliest;
    const to = query.to ?? addDays(today, DEFAULT_SEARCH_WINDOW_DAYS);
    if (from > to) return [];

    const missions = await new MissionsRepository(this.db).listScheduled({ from, to });
    return missions.map((m) => this.toSummary(m, today));
  }

  async getById(id: string, db: Queryable = this.db): Promise<MissionSummary> {
    const mission = await new MissionsRepository(db).findById(id);
    if (!mission) throw new NotFoundError('Mission', id);
    return this.toSummary(mission, this.today());
  }

  /** Loads a mission and guarantees it can still be booked. */
  async getBookable(id: string, db: Queryable = this.db): Promise<MissionSummary> {
    const mission = await this.getById(id, db);
    if (!mission.bookable) {
      throw new ConflictError('MISSION_NOT_BOOKABLE', `Mission "${id}" is no longer open for booking`);
    }
    return mission;
  }

  private toSummary(mission: MissionWithAvailability, today: string): MissionSummary {
    return { ...mission, bookable: isMissionBookable(mission, today) };
  }
}
