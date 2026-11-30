import type { Queryable } from '../db/database.js';
import type { Clock } from '../lib/dates.js';
import type { MissionStatus } from '../modules/missions/missions.types.js';

/** All DB-backed tests run "today" = 2027-01-01, so bookings close for launches before 2027-01-15. */
export const TODAY = '2027-01-01';
export const fixedClock: Clock = () => new Date(`${TODAY}T12:00:00.000Z`);

export interface CabinFixture {
  id: string;
  name?: string;
  maxGuests?: number;
  amenities?: string[];
  sortOrder?: number;
}

export async function insertCabin(db: Queryable, cabin: CabinFixture): Promise<void> {
  await db.query(
    `INSERT INTO cabins (id, name, description, max_guests, amenities, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      cabin.id,
      cabin.name ?? `Cabin ${cabin.id}`,
      `Description of ${cabin.id}`,
      cabin.maxGuests ?? 2,
      cabin.amenities ?? ['Window'],
      cabin.sortOrder ?? 0,
    ],
  );
}

export interface MissionFixture {
  id: string;
  name?: string;
  launchDate?: string;
  returnDate?: string;
  status?: MissionStatus;
  /** Cabins offered: cabinId → { inventory, price }. */
  cabins?: Record<string, { inventory: number; pricePerGuestCents: number }>;
}

export async function insertMission(db: Queryable, mission: MissionFixture): Promise<void> {
  const launchDate = mission.launchDate ?? '2027-03-01';
  await db.query(
    `INSERT INTO missions (id, name, destination, description, launch_date, return_date, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      mission.id,
      mission.name ?? `Mission ${mission.id}`,
      'Low Earth Orbit',
      'Test mission',
      launchDate,
      mission.returnDate ?? '2027-03-08',
      mission.status ?? 'scheduled',
    ],
  );
  for (const [cabinId, offer] of Object.entries(mission.cabins ?? {})) {
    await db.query(
      `INSERT INTO mission_cabins (mission_id, cabin_id, inventory, price_per_guest_cents)
       VALUES ($1, $2, $3, $4)`,
      [mission.id, cabinId, offer.inventory, offer.pricePerGuestCents],
    );
  }
}

/**
 * Standard scenario:
 *  - cabins: `pod` (1 guest), `suite` (2 guests), `family` (4 guests)
 *  - `aurora`  launches 2027-03-01, all cabins available
 *  - `late`    launches 2027-01-10 (inside the booking cut-off)
 *  - `scrubbed` is cancelled
 */
export async function seedScenario(db: Queryable): Promise<void> {
  await insertCabin(db, { id: 'pod', name: 'Orbital Pod', maxGuests: 1, sortOrder: 0 });
  await insertCabin(db, { id: 'suite', name: 'Panorama Suite', maxGuests: 2, sortOrder: 1 });
  await insertCabin(db, { id: 'family', name: 'Commander Suite', maxGuests: 4, sortOrder: 2 });

  await insertMission(db, {
    id: 'aurora',
    name: 'Aurora I',
    launchDate: '2027-03-01',
    returnDate: '2027-03-04',
    cabins: {
      pod: { inventory: 2, pricePerGuestCents: 100_000_00 },
      suite: { inventory: 1, pricePerGuestCents: 150_000_00 },
      family: { inventory: 1, pricePerGuestCents: 200_000_00 },
    },
  });
  await insertMission(db, {
    id: 'late',
    launchDate: '2027-01-10',
    returnDate: '2027-01-13',
    cabins: { pod: { inventory: 2, pricePerGuestCents: 90_000_00 } },
  });
  await insertMission(db, {
    id: 'scrubbed',
    status: 'cancelled',
    launchDate: '2027-04-01',
    returnDate: '2027-04-05',
    cabins: { pod: { inventory: 2, pricePerGuestCents: 90_000_00 } },
  });
}

export const adultGuest = (overrides: Partial<Record<string, string>> = {}) => ({
  firstName: 'Ada',
  lastName: 'Lovelace',
  dateOfBirth: '1990-05-17',
  nationality: 'GB',
  ...overrides,
});

/** A valid raw request body (pre-validation) for `aurora` / `suite`. */
export const bookingBody = (overrides: Record<string, unknown> = {}) => ({
  missionId: 'aurora',
  cabinId: 'suite',
  contact: { email: 'ada@example.com', phone: '+44 20 7946 0958' },
  guests: [adultGuest(), adultGuest({ firstName: 'Charles', lastName: 'Babbage', dateOfBirth: '1985-12-26' })],
  specialRequests: 'Vegetarian meals',
  ...overrides,
});
