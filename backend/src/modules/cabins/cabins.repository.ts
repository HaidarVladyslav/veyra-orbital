import type { Queryable } from '../../db/database.js';

export interface MissionCabin {
  id: string;
  name: string;
  description: string;
  maxGuests: number;
  amenities: string[];
  pricePerGuestCents: number;
  remaining: number;
}

interface MissionCabinRow {
  id: string;
  name: string;
  description: string;
  max_guests: number;
  amenities: string[];
  price_per_guest_cents: number;
  remaining: number;
}

const SELECT_MISSION_CABINS = `
  SELECT c.id, c.name, c.description, c.max_guests, c.amenities,
         a.price_per_guest_cents, GREATEST(a.remaining, 0) AS remaining
  FROM mission_cabin_availability a
  JOIN cabins c ON c.id = a.cabin_id
`;

function toMissionCabin(row: MissionCabinRow): MissionCabin {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    maxGuests: row.max_guests,
    amenities: row.amenities,
    pricePerGuestCents: row.price_per_guest_cents,
    remaining: row.remaining,
  };
}

export class CabinsRepository {
  constructor(private readonly db: Queryable) {}

  async listForMission(missionId: string): Promise<MissionCabin[]> {
    const rows = await this.db.query<MissionCabinRow>(
      `${SELECT_MISSION_CABINS} WHERE a.mission_id = $1 ORDER BY c.sort_order, c.id`,
      [missionId],
    );
    return rows.map(toMissionCabin);
  }

  async findForMission(missionId: string, cabinId: string): Promise<MissionCabin | undefined> {
    const [row] = await this.db.query<MissionCabinRow>(
      `${SELECT_MISSION_CABINS} WHERE a.mission_id = $1 AND a.cabin_id = $2`,
      [missionId, cabinId],
    );
    return row && toMissionCabin(row);
  }

  /**
   * Row-locks the mission/cabin inventory until the surrounding transaction ends, so
   * concurrent bookings for the same cabin are serialised and can't oversell.
   * Returns false if the mission doesn't offer this cabin.
   */
  async lockInventory(missionId: string, cabinId: string): Promise<boolean> {
    const rows = await this.db.query(
      'SELECT 1 FROM mission_cabins WHERE mission_id = $1 AND cabin_id = $2 FOR UPDATE',
      [missionId, cabinId],
    );
    return rows.length > 0;
  }
}
