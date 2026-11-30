# Backend — mission booking API

Express 5 + PostgreSQL. Powers the 4-step booking form: **mission date → cabin → guest details → confirmation**.

## Setup

```bash
cp .env.example .env     # set DATABASE_URL to your Neon / Supabase / Railway Postgres
npm run db:seed          # apply migrations + insert demo missions & cabins
npm run dev
```

Without `DATABASE_URL` (and `NODE_ENV` ≠ `production`) the server falls back to an embedded
[PGlite](https://pglite.dev) Postgres stored in `.data/pglite`, so it runs with zero setup.
Migrations run automatically on start; demo data is seeded when the DB is empty (`SEED_ON_START`).

| Script | |
| --- | --- |
| `npm test` / `npm run test:coverage` | Unit + HTTP tests (in-memory Postgres, no server needed) |
| `npm run typecheck` | |
| `npm run db:migrate` / `npm run db:seed` | Against `DATABASE_URL` |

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
