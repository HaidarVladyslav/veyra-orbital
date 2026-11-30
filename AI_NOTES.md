# AI notes

I used **Claude Code** (in VS Code) as my main tool for the whole project. I wrote the requirements, made the product and
architecture decisions, and reviewed the results. Claude wrote most of the code, ran the tests, and checked the UI in a headless browser.

## How I used Claude, and for which parts

I ran **two Claude Code sessions in parallel** on the same repo, so frontend and backend work could move at the same time:

| Session | Parts |
| --- | --- |
| Landing | Project scaffold (Vite + React 19, Express 5, npm workspaces); choosing GSAP + ScrollTrigger + Lenis; intro and hero; the pinned launch → orbit → station → return story; the station interior tour (cabins, views, experiences); the 3D station explorer (three.js) with hover preview cards; mission tiers; animated FAQ; footer; hoverable planets in the hero (real planet colours, name labels, and real NASA/ESA planet sounds behind a sound toggle); responsive and performance passes (checked with Lighthouse) |
| Booking | Backend API and PostgreSQL schema for the multi-step form; unit and HTTP tests; hosting setup (Neon/Supabase/Railway); the frontend "Reserve a seat" flow with validation, loading, error and success states, and its tests; this file and `CLAUDE.md` |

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

6. *"do they have like 'sounds of planet anywhere used'? - if yes, can we add?"*. Claude researched what exists
   (Perseverance microphone audio from Mars, NASA's "Earth's Song", ESA BepiColombo sonifications for Mercury and Venus),
   asked me to choose between real recordings and synthesized tones and how sound should be switched on, then trimmed
   and loudness-matched the clips and credited every source.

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
  fell behind. The fix is to fast-forward `main` (`git checkout main && git merge --ff-only feature/booking-api`).
  `CLAUDE.md` now tells every session to check and report the actual branch before committing.
- **Planet labels were hidden behind the headline.** The first version drew each planet's name inside the orbit layer,
  so a planet passing behind "Beyond orbit." had its label covered. Claude caught this in a headless screenshot and moved
  the label to a layer above the text.
- **Not every planet has a usable recording.** ESA's Venus flyby audio is only published on SoundCloud, with no file to
  download, so Venus uses a synthesized tone that is labelled "Synthesized" in the UI. ESA's licence for the Mercury clip
  (CC BY-SA 3.0 IGO or ESA Standard Licence) still has to be confirmed before a commercial launch.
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
- Git remote setup, the GitHub repository, and the `DATABASE_URL` / hosting configuration.
- _TODO (author): list any code you edited by hand, e.g. copy, colors or animation timings._
