# Veyra Orbital

Launch website for **Veyra Orbital**, a fictional company selling seven-night stays aboard a private space station in
low Earth orbit, with first flights in 2031. It has a scroll-driven landing page and a "Reserve a seat" booking flow
saved through its own API.

- **Live site:** https://veyra-orbital.vercel.app
- **API:** https://veyra-orbital.onrender.com (health check: `/api/health`)
- **How AI was used:** [AI_NOTES.md](AI_NOTES.md) · project conventions: [CLAUDE.md](CLAUDE.md)

## What's inside

**Landing page.** A hero that lands in about 3 seconds, a pinned scroll story (launch → orbit → station → return) with
a tour of the cabins, views and experiences, a 3D station you can rotate with preview cards per module, three suites
(no checkout), an FAQ and a footer. It works from 375 to 1920px, and every animation has a reduced-motion version.

**Reserve a seat.** A four-step form (departure → suite → guest details → confirmation) with client and server
validation, plus loading, error and success states. Bookings are saved in PostgreSQL inside a transaction that locks
suite inventory, so the last suite can't be sold twice.

| | Stack | Hosting |
|---|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, GSAP + Lenis, three.js (React Three Fiber), React Query, react-hook-form + Zod | Vercel |
| Backend | Node.js, Express 5, TypeScript, Zod, PostgreSQL (`pg`) | Render |
| Database | PostgreSQL | Neon |

## Run it locally

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev        # API on :3001, site on :5173 (Vite proxies /api)
```

No database server is needed for local development: without `DATABASE_URL` the API uses an embedded Postgres
(PGlite), runs its migrations and seeds the 2031 departures. To use Neon or another Postgres, see
[backend/README.md](backend/README.md).

```bash
npm test -w backend      # unit + HTTP tests on in-memory Postgres
npm test -w frontend     # component and flow tests
npm run build            # both workspaces
```

## Repository layout

```
frontend/   Vite + React app: landing sections in src/components/landing, booking flow in src/features/reserve
backend/    Express API: one module per booking step in src/modules, migrations and seed in src/db
```

More detail: [frontend/README.md](frontend/README.md) · [backend/README.md](backend/README.md)
