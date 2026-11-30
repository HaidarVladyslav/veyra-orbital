import type { Queryable } from '../../db/database.js';
import type { Mission, MissionDateRange, MissionStatus } from './missions.types.js';

interface MissionRow {
  id: string;
  name: string;
  destination: string;
  description: string;
  launch_date: string;
  return_date: string;
  duration_days: number;
  status: MissionStatus;
}

export interface MissionWithAvailability extends Mission {
  cabinsAvailable: number;
  fromPricePerGuestCents: number | null;
}

interface MissionWithAvailabilityRow extends MissionRow {
  cabins_available: number;
  from_price_cents: number | null;
}

// Dates are cast to text so both drivers return plain `YYYY-MM-DD` strings (no timezone shifts).
const MISSION_COLUMNS = `
  m.id, m.name, m.destination, m.description,
  m.launch_date::text AS launch_date,
  m.return_date::text AS return_date,
  (m.return_date - m.launch_date) AS duration_days,
  m.status
`;

function toMission(row: MissionRow): Mission {
  return {
    id: row.id,
    name: row.name,
    destination: row.destination,
    description: row.description,
    launchDate: row.launch_date,
    returnDate: row.return_date,
    durationDays: row.duration_days,
    status: row.status,
  };
}

export class MissionsRepository {
  constructor(private readonly db: Queryable) {}

  async findById(id: string): Promise<MissionWithAvailability | undefined> {
    const [row] = await this.db.query<MissionWithAvailabilityRow>(
      `${this.selectWithAvailability()} WHERE m.id = $1 GROUP BY m.id`,
      [id],
    );
    return row && this.toMissionWithAvailability(row);
  }

  async listScheduled(range: MissionDateRange): Promise<MissionWithAvailability[]> {
    const rows = await this.db.query<MissionWithAvailabilityRow>(
      `${this.selectWithAvailability()}
       WHERE m.status = 'scheduled'
         AND m.launch_date >= $1
         AND ($2::date IS NULL OR m.launch_date <= $2)
       GROUP BY m.id
       ORDER BY m.launch_date, m.id`,
      [range.from, range.to ?? null],
    );
    return rows.map((row) => this.toMissionWithAvailability(row));
  }

  private selectWithAvailability(): string {
    return `
      SELECT ${MISSION_COLUMNS},
        COALESCE(SUM(GREATEST(a.remaining, 0)), 0)::int AS cabins_available,
        MIN(a.price_per_guest_cents) FILTER (WHERE a.remaining > 0) AS from_price_cents
      FROM missions m
      LEFT JOIN mission_cabin_availability a ON a.mission_id = m.id
    `;
  }

  private toMissionWithAvailability(row: MissionWithAvailabilityRow): MissionWithAvailability {
    return {
      ...toMission(row),
      cabinsAvailable: row.cabins_available,
      fromPricePerGuestCents: row.from_price_cents,
    };
  }
}
