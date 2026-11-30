import { addDays, systemClock, toIsoDate, type Clock } from '../lib/dates.js';
import type { Database } from './database.js';

export const SEED_CABINS = [
  {
    id: 'orbital-pod',
    name: 'Orbital Pod',
    description: 'A private sleeping pod with a porthole view of Earth.',
    maxGuests: 1,
    amenities: ['Porthole window', 'Sleeping restraint', 'Personal comms panel'],
  },
  {
    id: 'panorama-suite',
    name: 'Panorama Suite',
    description: 'A twin suite built around a floor-to-ceiling cupola window.',
    maxGuests: 2,
    amenities: ['Cupola window', 'Private hygiene bay', 'Zero-g lounge'],
  },
  {
    id: 'commander-suite',
    name: 'Commander Suite',
    description: 'The largest module on board, with room for a family or crew of four.',
    maxGuests: 4,
    amenities: ['Dual cupola windows', 'Private galley', 'Dedicated crew host', 'EVA viewing slot'],
  },
] as const;

const MISSION_TEMPLATES = [
  { name: 'Aurora', destination: 'Low Earth Orbit', durationDays: 3, priceFactor: 1 },
  { name: 'Meridian', destination: 'Orbital Station Nexa-1', durationDays: 7, priceFactor: 1.6 },
  { name: 'Selene', destination: 'Lunar Flyby', durationDays: 10, priceFactor: 2.4 },
] as const;

const BASE_PRICE_CENTS: Record<string, number> = {
  'orbital-pod': 250_000_00,
  'panorama-suite': 320_000_00,
  'commander-suite': 410_000_00,
};

const INVENTORY: Record<string, number> = {
  'orbital-pod': 6,
  'panorama-suite': 3,
  'commander-suite': 1,
};

const MISSION_COUNT = 9;
const FIRST_LAUNCH_IN_DAYS = 21;
const DAYS_BETWEEN_LAUNCHES = 18;

/**
 * Inserts demo cabins and a rolling schedule of upcoming missions. Dates are relative
 * to `clock` so the demo never goes stale. No-op if missions already exist.
 * Returns true if data was inserted.
 */
export async function seedDemoData(db: Database, clock: Clock = systemClock): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [{ count }] = await tx.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM missions');
    if (count > 0) return false;

    for (const [index, cabin] of SEED_CABINS.entries()) {
      await tx.query(
        `INSERT INTO cabins (id, name, description, max_guests, amenities, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [cabin.id, cabin.name, cabin.description, cabin.maxGuests, [...cabin.amenities], index],
      );
    }

    const today = toIsoDate(clock());
    for (let i = 0; i < MISSION_COUNT; i += 1) {
      const template = MISSION_TEMPLATES[i % MISSION_TEMPLATES.length];
      const flightNumber = Math.floor(i / MISSION_TEMPLATES.length) + 1;
      const id = `${template.name.toLowerCase()}-${String(flightNumber).padStart(2, '0')}`;
      const launchDate = addDays(today, FIRST_LAUNCH_IN_DAYS + i * DAYS_BETWEEN_LAUNCHES);

      await tx.query(
        `INSERT INTO missions (id, name, destination, description, launch_date, return_date)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          id,
          `${template.name} ${toRoman(flightNumber)}`,
          template.destination,
          `${template.durationDays} days to ${template.destination}.`,
          launchDate,
          addDays(launchDate, template.durationDays),
        ],
      );

      for (const cabin of SEED_CABINS) {
        await tx.query(
          `INSERT INTO mission_cabins (mission_id, cabin_id, inventory, price_per_guest_cents)
           VALUES ($1, $2, $3, $4)`,
          [id, cabin.id, INVENTORY[cabin.id], Math.round(BASE_PRICE_CENTS[cabin.id] * template.priceFactor)],
        );
      }
    }
    return true;
  });
}

function toRoman(n: number): string {
  return ['I', 'II', 'III', 'IV', 'V'][n - 1] ?? String(n);
}
