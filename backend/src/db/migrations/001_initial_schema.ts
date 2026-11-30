import type { Migration } from './index.js';

export const initialSchema: Migration = {
  version: 1,
  name: 'initial_schema',
  up: /* sql */ `
    CREATE TABLE missions (
      id           TEXT PRIMARY KEY,
      name         TEXT NOT NULL,
      destination  TEXT NOT NULL,
      description  TEXT NOT NULL,
      launch_date  DATE NOT NULL,
      return_date  DATE NOT NULL,
      status       TEXT NOT NULL DEFAULT 'scheduled'
                   CHECK (status IN ('scheduled', 'cancelled', 'completed')),
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT missions_dates_check CHECK (return_date > launch_date)
    );
    CREATE INDEX missions_status_launch_date_idx ON missions (status, launch_date);

    CREATE TABLE cabins (
      id           TEXT PRIMARY KEY,
      name         TEXT NOT NULL,
      description  TEXT NOT NULL,
      max_guests   INTEGER NOT NULL CHECK (max_guests BETWEEN 1 AND 8),
      amenities    TEXT[] NOT NULL DEFAULT '{}',
      sort_order   INTEGER NOT NULL DEFAULT 0
    );

    -- Which cabins a mission offers, how many units, and at what price.
    CREATE TABLE mission_cabins (
      mission_id             TEXT NOT NULL REFERENCES missions (id) ON DELETE CASCADE,
      cabin_id               TEXT NOT NULL REFERENCES cabins (id) ON DELETE RESTRICT,
      inventory              INTEGER NOT NULL CHECK (inventory >= 0),
      price_per_guest_cents  INTEGER NOT NULL CHECK (price_per_guest_cents >= 0),
      PRIMARY KEY (mission_id, cabin_id)
    );

    CREATE TABLE bookings (
      id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      reference              TEXT NOT NULL UNIQUE,
      mission_id             TEXT NOT NULL,
      cabin_id               TEXT NOT NULL,
      status                 TEXT NOT NULL DEFAULT 'confirmed'
                             CHECK (status IN ('confirmed', 'cancelled')),
      guest_count            INTEGER NOT NULL CHECK (guest_count > 0),
      price_per_guest_cents  INTEGER NOT NULL CHECK (price_per_guest_cents >= 0),
      subtotal_cents         INTEGER NOT NULL CHECK (subtotal_cents >= 0),
      tax_rate_bps           INTEGER NOT NULL CHECK (tax_rate_bps >= 0),
      taxes_cents            INTEGER NOT NULL CHECK (taxes_cents >= 0),
      total_cents            INTEGER NOT NULL,
      currency               CHAR(3) NOT NULL,
      contact_email          TEXT NOT NULL,
      contact_phone          TEXT NOT NULL,
      special_requests       TEXT,
      created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (mission_id, cabin_id) REFERENCES mission_cabins (mission_id, cabin_id),
      CONSTRAINT bookings_total_check CHECK (total_cents = subtotal_cents + taxes_cents)
    );
    CREATE INDEX bookings_mission_cabin_status_idx ON bookings (mission_id, cabin_id, status);

    -- Guests travelling on a booking; position 0 is the lead guest.
    CREATE TABLE booking_guests (
      booking_id     UUID NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
      position       SMALLINT NOT NULL CHECK (position >= 0),
      first_name     TEXT NOT NULL,
      last_name      TEXT NOT NULL,
      date_of_birth  DATE NOT NULL,
      nationality    CHAR(2) NOT NULL,
      PRIMARY KEY (booking_id, position)
    );

    -- One booking occupies one cabin unit; remaining = inventory - confirmed bookings.
    CREATE VIEW mission_cabin_availability AS
    SELECT
      mc.mission_id,
      mc.cabin_id,
      mc.inventory,
      mc.price_per_guest_cents,
      mc.inventory - COALESCE(b.booked, 0) AS remaining
    FROM mission_cabins mc
    LEFT JOIN (
      SELECT mission_id, cabin_id, COUNT(*)::int AS booked
      FROM bookings
      WHERE status = 'confirmed'
      GROUP BY mission_id, cabin_id
    ) b USING (mission_id, cabin_id);
  `,
};
