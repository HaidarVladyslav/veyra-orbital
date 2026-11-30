import type { Database, Queryable } from './database.js';

/*
 * Launch catalogue for Veyra Orbital: one product — seven nights aboard Veyra Station in low
 * Earth orbit — sold in three suite classes, with fortnightly departures from 14 March 2031.
 * Keep in sync with the landing page (Suites section, FAQ) in frontend/src/components/landing.
 */

export const STATION_NAME = 'Veyra Station';
export const DESTINATION = 'Veyra Station · Low Earth Orbit';
export const STAY_NIGHTS = 7;

export const SEED_CABINS = [
  {
    id: 'orbit-suite',
    name: 'Orbit Suite',
    description: 'A private suite for one, with a porthole that frames the planet as you sleep.',
    maxGuests: 1,
    amenities: ['12 m² private suite', 'Earth-facing porthole', 'Personal comms and lighting'],
    inventory: 6,
    pricePerGuestCents: 395_000_00,
  },
  {
    id: 'panorama-suite',
    name: 'Panorama Suite',
    description: 'A suite for two, built around a floor-to-ceiling window onto the Earth.',
    maxGuests: 2,
    amenities: ['18 m² suite for two', 'Floor-to-ceiling window', 'Private hygiene bay'],
    inventory: 4,
    pricePerGuestCents: 450_000_00,
  },
  {
    id: 'commander-suite',
    name: 'Commander Suite',
    description: 'The largest suite aboard, for a family or a party of four, with a dedicated host.',
    maxGuests: 4,
    amenities: ['32 m² suite for up to four', 'Dual cupola windows', 'Private galley', 'Dedicated crew host'],
    inventory: 2,
    pricePerGuestCents: 520_000_00,
  },
] as const;

export const FIRST_DEPARTURE = '2031-03-14';
export const DEPARTURE_COUNT = 12;
export const DAYS_BETWEEN_DEPARTURES = 14;

export interface SeedMission {
  id: string;
  name: string;
  launchDate: string;
  returnDate: string;
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The 2031 departure schedule: VO-01 … VO-12. */
export function seedMissions(): SeedMission[] {
  return Array.from({ length: DEPARTURE_COUNT }, (_, i) => {
    const launchDate = addDays(FIRST_DEPARTURE, i * DAYS_BETWEEN_DEPARTURES);
    const number = String(i + 1).padStart(2, '0');
    return {
      id: `vo-${number}`,
      name: i === 0 ? `Flight VO-${number} · Inaugural` : `Flight VO-${number}`,
      launchDate,
      returnDate: addDays(launchDate, STAY_NIGHTS),
    };
  });
}

async function insertCatalogue(tx: Queryable): Promise<void> {
  for (const [index, cabin] of SEED_CABINS.entries()) {
    await tx.query(
      `INSERT INTO cabins (id, name, description, max_guests, amenities, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [cabin.id, cabin.name, cabin.description, cabin.maxGuests, [...cabin.amenities], index],
    );
  }

  for (const mission of seedMissions()) {
    await tx.query(
      `INSERT INTO missions (id, name, destination, description, launch_date, return_date)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        mission.id,
        mission.name,
        DESTINATION,
        `${STAY_NIGHTS} nights aboard ${STATION_NAME}.`,
        mission.launchDate,
        mission.returnDate,
      ],
    );
    for (const cabin of SEED_CABINS) {
      await tx.query(
        `INSERT INTO mission_cabins (mission_id, cabin_id, inventory, price_per_guest_cents)
         VALUES ($1, $2, $3, $4)`,
        [mission.id, cabin.id, cabin.inventory, cabin.pricePerGuestCents],
      );
    }
  }
}

/** Inserts the launch catalogue when the database has no missions. Returns true if it inserted. */
export async function seedDemoData(db: Database): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [{ count }] = await tx.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM missions');
    if (count > 0) return false;
    await insertCatalogue(tx);
    return true;
  });
}

/**
 * Replaces ALL catalogue data — and every booking — with the launch catalogue. Destructive:
 * only for demo databases. Used by `npm run db:reseed -- --confirm`.
 */
export async function reseedDemoData(db: Database): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.exec('TRUNCATE booking_guests, bookings, mission_cabins, missions, cabins CASCADE');
    await insertCatalogue(tx);
  });
}
