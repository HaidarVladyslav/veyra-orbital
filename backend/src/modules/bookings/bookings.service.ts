import type { Database, Queryable } from '../../db/database.js';
import { ageOn } from '../../lib/dates.js';
import { BusinessRuleError, ConflictError, NotFoundError, type FieldIssue } from '../../lib/errors.js';
import { generateReference, type ReferenceGenerator } from '../../lib/reference.js';
import type { CabinsService } from '../cabins/cabins.service.js';
import type { MissionsService } from '../missions/missions.service.js';
import { MIN_GUEST_AGE } from './bookings.policy.js';
import { calculatePrice } from './bookings.pricing.js';
import { BookingsRepository } from './bookings.repository.js';
import type { BookingRequest } from './bookings.schemas.js';
import type { Booking, BookingQuote } from './bookings.types.js';

const MAX_REFERENCE_ATTEMPTS = 5;

export interface BookingsServiceDeps {
  db: Database;
  missions: MissionsService;
  cabins: CabinsService;
  generateReference?: ReferenceGenerator;
}

/** Steps 3–4 — validate guest details, quote the confirmation, and persist the booking. */
export class BookingsService {
  private readonly db: Database;
  private readonly missions: MissionsService;
  private readonly cabins: CabinsService;
  private readonly generateReference: ReferenceGenerator;

  constructor(deps: BookingsServiceDeps) {
    this.db = deps.db;
    this.missions = deps.missions;
    this.cabins = deps.cabins;
    this.generateReference = deps.generateReference ?? generateReference;
  }

  /** Checks every business rule and returns the summary shown on the confirmation step. */
  quote(request: BookingRequest): Promise<BookingQuote> {
    return this.evaluate(request, this.db, false);
  }

  /**
   * Re-validates and persists the booking atomically. The cabin inventory row is locked
   * for the duration of the transaction so concurrent submissions can't oversell.
   */
  async create(request: BookingRequest): Promise<Booking> {
    return this.db.transaction(async (tx) => {
      const quote = await this.evaluate(request, tx, true);
      const repo = new BookingsRepository(tx);
      const reference = await this.newReference(repo);
      await repo.insert(reference, quote);

      const booking = await repo.findByReference(reference);
      if (!booking) throw new Error(`Booking ${reference} vanished after insert`);
      return booking;
    });
  }

  async getByReference(reference: string): Promise<Booking> {
    const booking = await new BookingsRepository(this.db).findByReference(reference);
    if (!booking) throw new NotFoundError('Booking', reference);
    return booking;
  }

  private async evaluate(request: BookingRequest, db: Queryable, lock: boolean): Promise<BookingQuote> {
    const mission = await this.missions.getBookable(request.missionId, db);
    const cabin = await this.cabins.getForMission(request.missionId, request.cabinId, { db, lock });

    if (request.guests.length > cabin.maxGuests) {
      throw new BusinessRuleError(
        'CABIN_CAPACITY_EXCEEDED',
        `${cabin.name} fits at most ${cabin.maxGuests} guest(s)`,
        [{ path: ['guests'], message: `Choose a larger cabin or reduce the party to ${cabin.maxGuests}` }],
      );
    }

    if (cabin.remaining < 1) {
      throw new ConflictError('CABIN_SOLD_OUT', `${cabin.name} is sold out on ${mission.name}`);
    }

    const underage: FieldIssue[] = request.guests.flatMap((guest, index) =>
      ageOn(guest.dateOfBirth, mission.launchDate) < MIN_GUEST_AGE
        ? [{ path: ['guests', index, 'dateOfBirth'], message: `Must be at least ${MIN_GUEST_AGE} on launch day` }]
        : [],
    );
    if (underage.length > 0) {
      throw new BusinessRuleError('GUEST_UNDERAGE', `All guests must be at least ${MIN_GUEST_AGE} on launch day`, underage);
    }

    return {
      mission: {
        id: mission.id,
        name: mission.name,
        destination: mission.destination,
        launchDate: mission.launchDate,
        returnDate: mission.returnDate,
      },
      cabin: { id: cabin.id, name: cabin.name },
      contact: request.contact,
      guests: request.guests,
      specialRequests: request.specialRequests,
      price: calculatePrice(cabin.pricePerGuestCents, request.guests.length),
    };
  }

  private async newReference(repo: BookingsRepository): Promise<string> {
    for (let attempt = 0; attempt < MAX_REFERENCE_ATTEMPTS; attempt += 1) {
      const reference = this.generateReference();
      if (!(await repo.referenceExists(reference))) return reference;
    }
    throw new Error('Could not generate a unique booking reference');
  }
}
