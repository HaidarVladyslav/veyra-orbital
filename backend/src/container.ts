import type { Database } from './db/database.js';
import { systemClock, type Clock } from './lib/dates.js';
import type { ReferenceGenerator } from './lib/reference.js';
import { BookingsService } from './modules/bookings/bookings.service.js';
import { CabinsService } from './modules/cabins/cabins.service.js';
import { MissionsService } from './modules/missions/missions.service.js';

export interface ContainerOptions {
  db: Database;
  clock?: Clock;
  generateReference?: ReferenceGenerator;
}

export interface Services {
  missions: MissionsService;
  cabins: CabinsService;
  bookings: BookingsService;
}

/** Composition root: wires services together. Tests pass a fixed clock / in-memory DB. */
export function createServices({ db, clock = systemClock, generateReference }: ContainerOptions): Services {
  const missions = new MissionsService(db, clock);
  const cabins = new CabinsService(db, missions);
  const bookings = new BookingsService({ db, missions, cabins, generateReference });
  return { missions, cabins, bookings };
}
