# Veyra Orbital

Launch website for **Veyra Orbital**, a fictional company selling seven-night stays aboard a private space station in
low Earth orbit, with first flights in 2031. It has a scroll-driven landing page and a "Reserve a seat" booking flow
saved through its own API.

**[Open the live site → veyra-orbital.vercel.app](https://veyra-orbital.vercel.app)**

<!--
  PREVIEW GIF (optional): a 5–10 s loop shown at the top. Autoplays, no sound.
  1. Export ~800px wide, 10–15 fps, under ~5 MB (e.g. the hero intro, or scrolling into the journey).
  2. Save it as docs/media/preview.gif and commit it.
  3. Remove these comment markers around the line below.

  [![Veyra Orbital: hero intro and scroll story](docs/media/preview.gif)](https://veyra-orbital.vercel.app)
-->

- **Live site:** https://veyra-orbital.vercel.app
- **API:** https://veyra-orbital.onrender.com (health check: `/api/health`)
- **How AI was used:** [AI_NOTES.md](AI_NOTES.md) · project conventions: [CLAUDE.md](CLAUDE.md)

## Demo

A walkthrough of the site and one code section (the booking transaction that stops the last suite being sold twice).

<!--
  WALKTHROUGH VIDEO (MP4, 3–5 min, with voice):
  1. On github.com, open this README, click the pencil (Edit), and drag the .mp4 into the editor at this spot.
     GitHub uploads it and inserts a link like https://github.com/user-attachments/assets/<id>
     On its own line, that link shows as a video player. Free GitHub plans accept videos up to 10 MB:
     export at 720p with a modest bitrate, or upload to YouTube (unlisted) or Loom and use the line below instead.
  2. Remove these comment markers.

  https://github.com/user-attachments/assets/REPLACE-WITH-VIDEO-ID

  Or, for YouTube/Loom:
  [▶ Watch the walkthrough (4 min)](https://REPLACE-WITH-VIDEO-LINK)
-->

What to look for on the live site:

- **Hero:** a ~3-second intro, then Earth with Veyra Station on its orbit. Optional ambient sound, NASA's "Earth's Song".
- **The journey:** scroll through launch → orbit → docking → the station's cabins, views and experiences → return.
- **Explore the station:** drag to rotate the 3D station, and hover or tap a module for its preview card.
- **Reserve a seat:** pick a departure and suite, enter guest details, and confirm. The booking is saved to PostgreSQL.
- **Reduced motion:** turn on your system's "Reduce motion" setting and reload. The journey becomes a static,
  stacked version and the other animations turn off.

## What's inside

**Landing page.** A hero that lands in about 3 seconds, a pinned scroll story (launch → orbit → station → return) with
a tour of the cabins, views and experiences, a 3D station you can rotate with preview cards per module, three suites
(no checkout), an FAQ and a footer. It works from 375 to 1920px, and every animation has a reduced-motion version.

**Reserve a seat.** A four-step form (departure → suite → guest details → confirmation) with client and server
validation, plus loading, error and success states. Bookings are saved in PostgreSQL inside a transaction that locks
suite inventory, so the last suite can't be sold twice.

## Stack

| Area | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4, self-hosted Space Grotesk |
| Motion | GSAP (ScrollTrigger, SplitText, MotionPath), Lenis smooth scrolling |
| 3D | three.js via React Three Fiber, lazy-loaded |
| Forms and data | React Query, react-hook-form, Zod |
| Backend | Node.js, Express 5, TypeScript, Zod |
| Database | PostgreSQL (`pg`); embedded PGlite for local dev and tests |
| Tests | Vitest, Testing Library, Supertest |
| Hosting | Vercel (frontend), Render (API), Neon (database) |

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
