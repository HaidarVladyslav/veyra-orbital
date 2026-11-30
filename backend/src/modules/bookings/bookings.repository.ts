import type { Queryable } from '../../db/database.js';
import type { Booking, BookingQuote, BookingStatus } from './bookings.types.js';

interface BookingRow {
  id: string;
  reference: string;
  status: BookingStatus;
  created_at: string;
  mission_id: string;
  mission_name: string;
  destination: string;
  launch_date: string;
  return_date: string;
  cabin_id: string;
  cabin_name: string;
  contact_email: string;
  contact_phone: string;
  special_requests: string | null;
  currency: string;
  guest_count: number;
  price_per_guest_cents: number;
  subtotal_cents: number;
  tax_rate_bps: number;
  taxes_cents: number;
  total_cents: number;
}

interface GuestRow {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  nationality: string;
}

export class BookingsRepository {
  constructor(private readonly db: Queryable) {}

  async referenceExists(reference: string): Promise<boolean> {
    const rows = await this.db.query('SELECT 1 FROM bookings WHERE reference = $1', [reference]);
    return rows.length > 0;
  }

  /** Persists a booking and its guests. Call inside a transaction. Returns the new booking id. */
  async insert(reference: string, quote: BookingQuote): Promise<string> {
    const { price } = quote;
    const [{ id }] = await this.db.query<{ id: string }>(
      `INSERT INTO bookings (
         reference, mission_id, cabin_id, guest_count,
         price_per_guest_cents, subtotal_cents, tax_rate_bps, taxes_cents, total_cents, currency,
         contact_email, contact_phone, special_requests
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING id`,
      [
        reference,
        quote.mission.id,
        quote.cabin.id,
        price.guestCount,
        price.pricePerGuestCents,
        price.subtotalCents,
        price.taxRateBps,
        price.taxesCents,
        price.totalCents,
        price.currency,
        quote.contact.email,
        quote.contact.phone,
        quote.specialRequests,
      ],
    );

    for (const [position, guest] of quote.guests.entries()) {
      await this.db.query(
        `INSERT INTO booking_guests (booking_id, position, first_name, last_name, date_of_birth, nationality)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, position, guest.firstName, guest.lastName, guest.dateOfBirth, guest.nationality],
      );
    }
    return id;
  }

  async findByReference(reference: string): Promise<Booking | undefined> {
    const [row] = await this.db.query<BookingRow>(
      `SELECT
         b.id::text AS id, b.reference, b.status,
         to_char(b.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at,
         m.id AS mission_id, m.name AS mission_name, m.destination,
         m.launch_date::text AS launch_date, m.return_date::text AS return_date,
         c.id AS cabin_id, c.name AS cabin_name,
         b.contact_email, b.contact_phone, b.special_requests,
         b.currency, b.guest_count, b.price_per_guest_cents, b.subtotal_cents,
         b.tax_rate_bps, b.taxes_cents, b.total_cents
       FROM bookings b
       JOIN missions m ON m.id = b.mission_id
       JOIN cabins c ON c.id = b.cabin_id
       WHERE b.reference = $1`,
      [reference],
    );
    if (!row) return undefined;

    const guests = await this.db.query<GuestRow>(
      `SELECT first_name, last_name, date_of_birth::text AS date_of_birth, nationality
       FROM booking_guests WHERE booking_id = $1 ORDER BY position`,
      [row.id],
    );

    return {
      id: row.id,
      reference: row.reference,
      status: row.status,
      createdAt: row.created_at,
      mission: {
        id: row.mission_id,
        name: row.mission_name,
        destination: row.destination,
        launchDate: row.launch_date,
        returnDate: row.return_date,
      },
      cabin: { id: row.cabin_id, name: row.cabin_name },
      contact: { email: row.contact_email, phone: row.contact_phone },
      guests: guests.map((g) => ({
        firstName: g.first_name,
        lastName: g.last_name,
        dateOfBirth: g.date_of_birth,
        nationality: g.nationality,
      })),
      specialRequests: row.special_requests,
      price: {
        currency: row.currency,
        pricePerGuestCents: row.price_per_guest_cents,
        guestCount: row.guest_count,
        subtotalCents: row.subtotal_cents,
        taxRateBps: row.tax_rate_bps,
        taxesCents: row.taxes_cents,
        totalCents: row.total_cents,
      },
    };
  }
}
