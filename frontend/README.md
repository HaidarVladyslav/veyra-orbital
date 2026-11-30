# Veyra Orbital — frontend

Landing page for orbital space trips: an intro and hero, a scroll-driven journey story, a 3D station explorer,
mission tiers, a multi-step "Reserve a seat" form, an FAQ and the footer.

Stack: React 19, TypeScript, Vite, Tailwind CSS 4, GSAP (ScrollTrigger, SplitText, MotionPath) with Lenis smooth
scrolling, three.js via React Three Fiber, React Query, react-hook-form and Zod.

## Scripts

Run from the repo root (or drop `-w frontend` inside this folder):

```bash
npm run dev                    # frontend :5173 + backend :3001 (Vite proxies /api)
npm run build -w frontend      # typecheck + production build
npm test -w frontend           # Vitest + Testing Library
npm run typecheck -w frontend
npm run lint -w frontend       # oxlint
```

Set `VITE_API_URL` (see `.env.example`) only when the API is deployed on a different origin.

## Page sections

Order is set in `src/App.tsx`:

| Section | Where | Notes |
|---|---|---|
| Hero | `components/landing/Hero.tsx` | ~3s intro, Mercury–Mars orbits with hover names, optional planet sounds |
| Journey | `components/landing/journey/` | Pinned launch → orbit → station (cabins, views, experiences) → return |
| Explore the station | `components/landing/station/` | three.js station, drag to rotate, hover or tap for preview cards |
| Missions | `components/landing/MissionTiers.tsx` | Aurora, Meridian, Selene. No checkout: links to the form |
| Reserve a seat | `features/reserve/` | Mission → cabin → guests → confirmation, saved through the API |
| FAQ | `components/landing/Faq.tsx` | Animated accordion, one answer open at a time |
| Footer | `components/landing/Footer.tsx` | Links and credits |

## Conventions

- **Motion:** import GSAP from `src/lib/gsap.ts`, and scroll or lock scrolling through `src/lib/scroll.ts`. Every
  animation has a `prefers-reduced-motion` path; the journey switches to `JourneyStatic.tsx`.
- **Responsive:** 375–1920px with no sideways scrolling. Side-by-side layouts start at the `lg` breakpoint (1024px).
- **Performance:** no per-frame blur filters, and three.js is lazy-loaded near its section and paused off screen.
  The font is self-hosted.
- **Planet sounds:** `src/lib/planetSound.ts`. Sound is off until the visitor uses the hero toggle; clips load only
  then. Sources and licences are in `public/audio/planets/CREDITS.md`, and the footer credits them.
