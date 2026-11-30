# CLAUDE.md

Veyra Orbital: a landing page for orbital space trips, with a scroll-driven story and a "Reserve a seat"
booking flow saved through our own API. npm workspaces monorepo: `frontend/` (Vite + React) and `backend/` (Express + PostgreSQL).

## Commands

```bash
npm run dev                      # backend :3001 + frontend :5173 (Vite proxies /api → :3001)
npm run build                    # both workspaces

npm test -w backend              # Vitest + Supertest on in-memory Postgres (PGlite) — no DB server needed
npm run typecheck -w backend
npm run db:seed -w backend       # migrate + insert demo missions/cabins into DATABASE_URL

npm test -w frontend             # Vitest + Testing Library (jsdom)
npm run typecheck -w frontend    # tsc -b
npm run lint -w frontend         # oxlint
```

Run the tests, typecheck and lint for every workspace you touched before saying a task is done.

## Backend (`backend/`)

- Express 5, TypeScript (NodeNext ESM: relative imports end in `.js`), Zod 4, `pg`.
- Database is Neon (project linked via root `neon.ts`; `neon env pull` writes root `.env.local`, which backend
  scripts load before `backend/.env`). Pooled `DATABASE_URL` for app traffic, direct `DATABASE_URL_UNPOOLED` for
  migrations/seed (`withSchemaConnection` in `src/db/connect.ts`). Keep the `pg` driver (long-running server). Without it (and NODE_ENV ≠ production) the
  server uses embedded PGlite in `.data/pglite`. Both sit behind the `Database` / `Queryable` interface in `src/db/database.ts`.
- One module per booking step in `src/modules/{missions,cabins,bookings}`, each with:
  `*.routes.ts` (HTTP only) → `*.service.ts` (rules, transactions) → `*.repository.ts` (SQL), plus
  `*.schemas.ts` (Zod), `*.policy.ts` (business constants), `*.types.ts`. Wiring is in `src/container.ts`.
- Responses: `{ data }` or `{ error: { code, message, details?: { path, message }[] } }`. Throw the
  `AppError` subclasses from `src/lib/errors.ts`; never send error responses from routes by hand.
- Money is integer cents. Calendar dates are `YYYY-MM-DD` strings; cast `DATE` columns with `::text` in SQL.
- Migrations: append a new file in `src/db/migrations/` and register it in `index.ts`. Never edit an applied migration.
- Booking creation re-validates everything inside a transaction and row-locks `mission_cabins` (`FOR UPDATE`). Keep it that way.
- Tests sit next to the code (`*.test.ts`) and use `src/test/{db,fixtures,app}.ts`, with the fixed clock at 2027-01-01.

## Frontend (`frontend/`)

- React 19, TypeScript 7 with `erasableSyntaxOnly` (no constructor parameter properties or enums),
  Tailwind 4 (theme in `src/index.css` via `@theme`; no tailwind config file), oxlint with React Compiler rules.
- Page order is in `src/App.tsx`: Hero → Journey → StationExplorer → Suites → ReserveSection → Faq → Footer.
- Animation: import GSAP only from `src/lib/gsap.ts` (plugins are registered there). Smooth scroll is Lenis
  (`components/SmoothScroll.tsx`); use `src/lib/scroll.ts` to lock scrolling or scroll to an element.
  Every animation needs a `prefers-reduced-motion` path (see `journey/JourneyStatic.tsx`).
- Must work from 375 to 1920px with no sideways scrolling. Keep mobile fast: no per-frame blur filters, and lazy-load heavy code (three.js).
- Text needs 4.5:1 contrast: on the dark background use `text-neutral-400` or lighter for readable text
  (`neutral-500` fails), and underline links inside running text instead of marking them by colour alone.
- Hero sound: `src/lib/earthSound.ts` (Web Audio) loops NASA's "Earth's Song" radio chorus. Off by default; it only
  starts from the toggle click (browsers need a user gesture) and loads the clip only then. The clip lives in
  `public/audio/earth/`; its source is credited in `CREDITS.md` there and in the footer. Add a credit whenever you add
  or change audio.
- Booking flow lives in `src/features/reserve/`:
  - `api/`: the fetch client (`ApiError`) and endpoints
  - `model/`: pure logic (step reducer, Zod validation that mirrors the backend, error mapping, formatting)
  - `components/`: one per step
  - `ui/`: form primitives

  Server data goes through React Query; forms use react-hook-form + `zodResolver`.
- `VITE_API_URL` sets the API origin when deployed separately; leave it empty in dev.
- Integration tests stub `fetch` with `src/test/fakeApi.ts`. jsdom polyfills (e.g. `matchMedia` for GSAP) live in `src/test/setup.ts`.

## Working rules

- Several Claude sessions may work in this repo at once. Commit only the files you changed, check
  `git branch --show-current` before committing, and report the actual branch.
- Commit only when asked, and never push unless asked. Never commit `.env` files or `.data/`.
- Keep the backend the source of truth: client-side validation is for instant feedback only.
