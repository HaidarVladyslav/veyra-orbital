# Veyra Orbital — frontend

Launch site for Veyra Orbital: seven nights aboard a private station in low Earth orbit, first flights 2031.
An intro and hero, a scroll-driven journey, a 3D station explorer, three suites, a multi-step "Reserve a seat"
form, an FAQ and the footer.

Stack: React 19, TypeScript, Vite, Tailwind CSS 4, GSAP (ScrollTrigger, SplitText, MotionPath) with Lenis smooth
scrolling, three.js via React Three Fiber, React Query, react-hook-form and Zod.

Live: https://veyra-orbital.vercel.app

## Scripts

Run from the repo root (or drop `-w frontend` inside this folder):

```bash
npm run dev                    # frontend :5173 + backend :3001 (Vite proxies /api)
npm run build -w frontend      # typecheck + production build
npm test -w frontend           # Vitest + Testing Library
npm run typecheck -w frontend
npm run lint -w frontend       # oxlint
```

Set `VITE_API_URL` (see `.env.example`) only when the API is deployed on a different origin. In production it
points at the Render API.

## Page sections

Order is set in `src/App.tsx`:

| Section | Where | Notes |
|---|---|---|
| Hero | `components/landing/Hero.tsx` | ~3s intro; Earth with Veyra Station on its orbit; optional ambient sound |
| Journey | `components/landing/journey/` | Pinned launch → orbit → station (cabins, views, experiences) → return |
| Explore the station | `components/landing/station/` | three.js station, drag to rotate, hover or tap for preview cards |
| Suites | `components/landing/Suites.tsx` | Orbit, Panorama and Commander. No checkout: each links to the form |
| Reserve a seat | `features/reserve/` | Departure → suite → guests → confirmation, saved through the API |
| FAQ | `components/landing/Faq.tsx` | Animated accordion, one answer open at a time |
| Footer | `components/landing/Footer.tsx` | Links and the sound credit |

## Conventions

- **Motion:** import GSAP from `src/lib/gsap.ts`, and scroll or lock scrolling through `src/lib/scroll.ts`. Every
  animation has a `prefers-reduced-motion` path; the journey switches to `JourneyStatic.tsx`.
- **Responsive:** 375–1920px with no sideways scrolling. Side-by-side layouts start at the `lg` breakpoint (1024px).
- **Performance:** no per-frame blur filters, and three.js is lazy-loaded near its section and paused off screen.
  The font is self-hosted.
- **Accessibility:** body text meets 4.5:1 contrast (use `text-neutral-400` or lighter on the dark background), and
  links inside text are underlined, not marked by colour alone.
- **Hero sound:** `src/lib/earthSound.ts` loops NASA's "Earth's Song". It is off until the visitor uses the hero
  toggle, and the clip loads only then. The source is credited in `public/audio/earth/CREDITS.md` and in the footer.
