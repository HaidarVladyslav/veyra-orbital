# Backend — mission booking API

Express 5 + PostgreSQL. Powers the 4-step booking form: **mission date → cabin → guest details → confirmation**.

## Setup

The project is linked to Neon (`neon.ts` in the repo root). To pull the database credentials:

```bash
neon login && neon env pull   # writes DATABASE_URL + DATABASE_URL_UNPOOLED to ../.env.local
npm run dev                   # migrations + demo seed run automatically on start
```

The backend scripts load `../.env.local` first and then `backend/.env`, which overrides it. App queries use the
pooled `DATABASE_URL`; migrations and seeding use the direct `DATABASE_URL_UNPOOLED`, as Neon recommends. For
another host, set `DATABASE_URL` in `backend/.env` instead (`cp .env.example .env`).

Without `DATABASE_URL` (and `NODE_ENV` ≠ `production`) the server falls back to an embedded
[PGlite](https://pglite.dev) Postgres stored in `.data/pglite`, so it runs with zero setup.
Migrations run automatically on start; demo data is seeded when the DB is empty (`SEED_ON_START`).

| Script | |
| --- | --- |
| `npm test` / `npm run test:coverage` | Unit + HTTP tests (in-memory Postgres, no server needed) |
| `npm run typecheck` | |
| `npm run db:migrate` / `npm run db:seed` | Against `DATABASE_URL` (seed only inserts when there are no missions) |
| `npm run db:reseed -- --confirm` | **Deletes all missions, suites and bookings**, then inserts the launch catalogue. Demo databases only. |

## API

All responses are `{ "data": ... }` or `{ "error": { "code", "message", "details?" } }`.
`details` is a list of `{ path, message }`, e.g. `{ "path": ["guests", 1, "dateOfBirth"], ... }`, so the form can show errors next to each field.

| Step | Method & path | Notes |
| --- | --- | --- |
| 1 | `GET /api/missions?from=YYYY-MM-DD&to=YYYY-MM-DD` | Bookable missions with `cabinsAvailable`, `fromPricePerGuestCents` |
| 1 | `GET /api/missions/:missionId` | |
| 2 | `GET /api/missions/:missionId/cabins?guests=N` | Cabins with `remaining`, `pricePerGuestCents`, `available` |
| 3 | `POST /api/bookings/validate/guest-details` | Validates `{ contact, guests, specialRequests }` only |
| 4 | `POST /api/bookings/quote` | Full validation + price summary for the confirmation screen; saves nothing |
| 4 | `POST /api/bookings` | Submits the booking → `201` with `reference` (e.g. `NX-7KQ4ZP`) |
| — | `GET /api/bookings/:reference` | Reload a confirmation |

Booking request body:

```json
{
  "missionId": "aurora-01",
  "cabinId": "panorama-suite",
  "contact": { "email": "ada@example.com", "phone": "+44 20 7946 0958" },
  "guests": [{ "firstName": "Ada", "lastName": "Lovelace", "dateOfBirth": "1990-05-17", "nationality": "GB" }],
  "specialRequests": "Vegetarian meals"
}
```

Error codes: `VALIDATION_ERROR` (400), `NOT_FOUND` (404), `MISSION_NOT_BOOKABLE` / `CABIN_SOLD_OUT` (409),
`CABIN_CAPACITY_EXCEEDED` / `GUEST_UNDERAGE` (422).

The catalogue (`src/db/seed.ts`) is the launch product: seven-night stays aboard Veyra Station, 12 fortnightly
departures from 14 March 2031, three suite classes (Orbit, Panorama, Commander; 12 suites per departure).

Business rules live in `modules/*/…policy.ts`: bookings close 14 days before launch, guests must be 18+ on
launch day, max 8 guests, 8% tax, one booking = one cabin unit. Amounts are integer cents.

## Structure

```
src/
  app.ts, container.ts, index.ts   HTTP app, dependency wiring, entrypoint
  config.ts
  db/        Database interface, pg + PGlite adapters, migrations, seed
  lib/       errors, dates, validation, booking references
  middleware/ error handling
  modules/
    missions/  step 1   (routes → service → repository, + schemas, policy, types)
    cabins/    step 2
    bookings/  steps 3–4 (+ pricing)
  test/      DB + fixture helpers for tests
```

Submissions are written in one transaction that row-locks the cabin inventory (`SELECT … FOR UPDATE`),
so concurrent bookings can't oversell the last cabin.
