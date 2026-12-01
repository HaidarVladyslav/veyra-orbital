# AI notes

**Live site:** https://veyra-orbital.vercel.app (frontend on Vercel) · **API:** https://veyra-orbital.onrender.com
(Node.js on Render) · **Database:** PostgreSQL on Neon

I used **Claude Code** (in VS Code) as my main tool for the whole project. I wrote the requirements, made the product and
architecture decisions, and reviewed the results. Claude wrote most of the code, ran the tests, and checked the UI in a headless browser.

## How I used Claude, and for which parts

I ran **two Claude Code sessions in parallel** on the same repo, so frontend and backend work could move at the same time:

| Session | Parts |
| --- | --- |
| Landing | Project scaffold (Vite + React 19, Express 5, npm workspaces); choosing GSAP + ScrollTrigger + Lenis; intro and hero; the pinned launch → orbit → station → return story; the station interior tour (cabins, views, experiences); the 3D station explorer (three.js) with hover preview cards; the tiers section; animated FAQ; footer; hero sound (NASA's "Earth's Song" behind an off-by-default toggle); responsive, performance and accessibility passes (checked with Lighthouse) |
| Booking | Backend API and PostgreSQL schema for the multi-step form; unit and HTTP tests; hosting setup (Neon/Supabase/Railway); the frontend "Reserve a seat" flow with validation, loading, error and success states, and its tests; this file and `CLAUDE.md` |

Late in the project I had all copy and data checked against the brief again. That pass replaced invented content
with the brief's single product (seven nights aboard a private station, first flights 2031): the tiers became the
Orbit, Panorama and Commander Suites, and the backend catalogue became twelve 2031 departures.

How I worked with it:
- **I gave requirements, not code.** I pasted the task brief section by section and let Claude propose a plan. Then I steered:
  where the form should live on the page, swapping section order, adding the hover previews, animating the FAQ.
- **I asked it to verify, not just write.** The backend has 137 tests and the frontend 73. UI work was checked with headless-browser
  screenshots at 375 and 1440px, and the mobile performance work with Lighthouse.
- **I kept commits small and scoped.** I asked each session to commit only its own part, without pushing.

## Key prompts

1. *"for react add tailwind and choose library that we gonna use for landing page with scroll-driven animation"*.
   Claude picked GSAP + ScrollTrigger + `@gsap/react` with Lenis smooth scroll, and explained why.
2. *"we should have this — Scroll-driven storytelling of the journey: launch → orbit → station → return — The station:
   cabins, views, experiences. I guess we are modifying station view here"*. This produced the pinned Journey section and the station tour.
3. *"we need to have like One interactive centrepiece, for example a 3D station or Earth you can rotate … but I want to
   have like preview of station cards on hover"*. This produced the drag-to-rotate three.js station with a preview card per module.
4. *"prepare backend endpoints and db to have this Multi-step form: mission date → cabin → guest details → confirmation —
   it must be covered with unit tests and well structured"*, followed mid-task by *"Submissions saved through your own
   API (Node.js + PostgreSQL; any free hosting such as Railway, Neon or Supabase is fine)"*.
5. *"can u start setup for frontend? [Reserve a seat requirements] what is best place to have it"*. Claude recommended an
   in-page `#reserve` section after the Journey over a modal or a separate route, explained why, and built it.

The project conventions Claude follows are in [CLAUDE.md](CLAUDE.md).

## Where Claude got it wrong, and how it was fixed

- **Picked a database before asking.** Claude started the backend on SQLite (`node:sqlite`). When I added the PostgreSQL
  requirement, it switched to `pg` behind a small `Database` interface. It also used PGlite (Postgres compiled to WASM),
  so tests and local dev still need no database server.
- **Rocket animation was wrong in the first version.** The rocket was sideways on the launch pad and missed the
  docking port. Claude caught this in its own headless screenshots and fixed the motion paths before handing it over.
- **Accessibility audit failure.** Lighthouse flagged the footer's text contrast (score 95). The colors were fixed.
- **Code that didn't match the project's strict settings:**
  - Constructor parameter properties, which the frontend's `erasableSyntaxOnly` forbids.
  - A config import without the `.ts` extension.
  - `watch()` and `new Date()` called during render, flagged by the React Compiler lint rules.

  The typecheck and lint runs caught all of them, and they were rewritten.
- **Duplicate validation messages.** Empty required fields showed two errors each ("required" plus a format error).
  A test caught it, and the "required" checks now stop further checks on that field (Zod's `abort: true`).
- **Tests crashed in jsdom.** GSAP's ScrollTrigger calls `window.matchMedia`, which jsdom lacks. A polyfill was added to the test setup.
- **Parallel sessions lost track of the branch.** The booking session created `feature/booking-api` for its commit. The
  landing session kept committing and reporting "on `main`", but its commits landed on the feature branch, so `main`
  fell behind. `main` was fast-forwarded, and `CLAUDE.md` now tells every session to check and report the actual
  branch before committing.
- **Content drifted from the brief.** Claude filled gaps with invented content: four orbiting planets with their own
  sounds in the hero, and three "missions" of 3, 7 and 10 days including a lunar flyby. The brief describes one product,
  a week-long stay aboard a station in low Earth orbit. Reviewing against the brief caught this, and the realignment pass
  replaced it with the Earth-focused hero, the three suites and the 2031 departures.
- **The live site fell behind the code.** Git had no author email configured, so commits used the machine's local
  address. Vercel blocked the deploy, and the live frontend kept serving an older build while the API already had the
  2031 catalogue. I found the blocked deployment in Vercel. Claude's first fix, an empty commit with a GitHub-linked email,
  was skipped too: Vercel only builds commits that change the `frontend/` root directory. The next real frontend commit
  deployed, and a check of the live site against `main` confirmed it.
- **Small accessibility misses.** Lighthouse on the live site flagged grey text just under the 4.5:1 contrast ratio and a
  link that was only distinguishable by colour. Both were fixed, along with a missing early connection to the API host.
- **A test claims more than it proves.** The "5 bookings at once can't oversell" test runs on PGlite, which has a
  single connection, so it can't truly race. The row lock (`SELECT … FOR UPDATE`) only gets a real test against hosted Postgres.

## What I wrote or changed by hand

- All requirements and product decisions:
  - Which brief items to build and in what order
  - Choosing PostgreSQL and free hosting
  - Placing the booking form inside the page
  - Section order (station explorer before "Reserve a seat")
  - Asking for hover previews and the FAQ animation
- Reviewing Claude's plans and results, and accepting, redirecting or rejecting them.
- **The deployment, done by me in the hosting dashboards.** Claude gave step-by-step instructions and then checked each
  step against the live URLs. The steps were mine:
  - **GitHub:** created the `veyra-orbital` repository and authenticated the first push.
  - **Neon:** signed in to the Neon CLI in the browser, so Claude could link the project and pull the connection strings.
  - **Render (API):** created the free web service from the repo with:
    - the region next to the database (Ohio, matching Neon's us-east-2)
    - the build and start commands
    - the environment variables (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NODE_ENV`, `NODE_VERSION`)
  - **Vercel (frontend):** imported the repo with `frontend` as the root directory and set `VITE_API_URL` to the Render URL.
  - **CORS:** changed `CORS_ORIGIN` on Render from `*` to the Vercel domain.
  - **Blocked deploy:** found the blocked Vercel deployment in the dashboard and reported the author-email error.
    Claude then set a GitHub-linked commit email for the repo.
- No code was edited by hand: every commit in the history was made through Claude Code and carries a
  `Co-Authored-By: Claude` line. My part was the requirements, the decisions above, and review.
