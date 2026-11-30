import { useRef } from 'react'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import { gsap, MotionPathPlugin, useGSAP } from '../../../lib/gsap'
import { chapters, eyebrow, steps } from './data'
import { InteriorArt } from './Interior'
import { Scene, Stars } from './Scene'

/*
 * Scroll-driven story: launch → orbit → station (cabins, views, experiences) → return.
 * The section is pinned and one scrubbed timeline drives the whole scene,
 * using the Scene's 1600×900 coordinate space.
 */

// Timeline positions (in timeline seconds) where each chapter in `chapters` begins.
const CHAPTER_AT = [0, 1.2, 2.6, 3.8, 4.6, 5.4, 6.5]
const INTERIOR_IN = 3.3 // camera zooms into the docked station
const INTERIOR_OUT = 5.95 // camera pulls back out
const RETURN = CHAPTER_AT[6]
const interiorChapters = chapters.filter((c) => c.interior)
// Off-stage x for the station (beyond the right edge at every supported aspect ratio)
const OFFSTAGE_X = 2100

type Point = { x: number; y: number }

/*
 * Moves the craft along a smooth curve through `points` (first point = start).
 * Position and heading are computed from the path rather than letting
 * MotionPathPlugin drive the SVG element, so scrubbing in either direction is exact.
 */
function craftPath(points: Point[], { rotate = false, curviness = 1.25 } = {}) {
  const raw = MotionPathPlugin.cacheRawPathMeasurements(MotionPathPlugin.arrayToRawPath(points, { curviness }))
  const at = (p: number) => MotionPathPlugin.getPositionOnPath(raw, p, true) as Point & { angle: number }
  const state = { p: 0 }
  return {
    startHeading: at(0).angle + 90,
    state,
    vars: {
      p: 1,
      onUpdate: () => {
        const pos = at(state.p)
        gsap.set('[data-craft]', { x: pos.x, y: pos.y })
        if (rotate) gsap.set('[data-craft-body]', { rotation: pos.angle + 90 })
      },
    },
  }
}

export function JourneyAnimated() {
  const root = useRef<HTMLElement>(null)
  const isWide = useMediaQuery('(min-width: 1024px)')

  useGSAP(
    () => {
      // Initial scene state
      gsap.set('[data-earth]', { svgOrigin: '0 0', x: 1000, y: 1250, scale: 2.4 })
      gsap.set('[data-craft]', { x: 1000, y: 600 })
      gsap.set('[data-craft-body]', { svgOrigin: '0 0', rotation: 0 })
      gsap.set('[data-station]', { svgOrigin: '0 0', x: OFFSTAGE_X, y: 200 })
      gsap.set('[data-flame]', { scaleY: 0, transformOrigin: '50% 0%' })
      gsap.set('[data-chute]', { scale: 0, opacity: 0, transformOrigin: '50% 100%' })
      gsap.set('[data-heat], [data-orbit-ring]', { opacity: 0 })
      gsap.set('[data-camera]', { svgOrigin: '1380 220' })
      gsap.set('[data-interior]', { autoAlpha: 0 })
      gsap.set('[data-interior-art]:not(:first-child)', { autoAlpha: 0 })
      gsap.set('[data-step]', { opacity: 0.35 })
      gsap.set('[data-step]:first-child', { opacity: 1 })

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: '+=800%',
          pin: true,
          scrub: 1,
        },
      })

      // ── 01 Launch ──
      tl.to('[data-flame]', { scaleY: 1, duration: 0.15 }, 0)
        .to('[data-craft]', { y: 120, duration: 1, ease: 'power2.in' }, 0.1)
        .to('[data-earth]', { y: 1750, duration: 1, ease: 'power1.in' }, 0.1)
        .to('[data-sky]', { opacity: 0, duration: 0.8 }, 0.2)
        .to('[data-stars]', { yPercent: 12, duration: 1.1 }, 0)

      // ── 02 Orbit ──
      const orbit = craftPath(
        [
          { x: 1000, y: 120 },
          { x: 1350, y: 250 },
          { x: 1460, y: 470 },
          { x: 1000, y: 770 },
          { x: 540, y: 470 },
          { x: 1000, y: 170 },
          { x: 1300, y: 230 },
        ],
        { rotate: true },
      )
      tl.to('[data-earth]', { x: 1000, y: 470, scale: 1, duration: 0.6, ease: 'power2.out' }, 1.1)
        .to('[data-flame]', { scaleY: 0.35, duration: 0.2 }, 1.1)
        .to('[data-orbit-ring]', { opacity: 1, duration: 0.3 }, 1.3)
        // Gravity turn: pitch over to match the orbit's initial heading
        .to('[data-craft-body]', { rotation: orbit.startHeading, duration: 0.3, ease: 'power1.inOut' }, 0.85)
        .to(orbit.state, { ...orbit.vars, duration: 1.3 }, 1.15)

      // ── 03 Station ──
      const dock = craftPath([{ x: 1300, y: 230 }, { x: 1380, y: 400 }, { x: 1380, y: 268 }], { curviness: 1 })
      tl.to('[data-station]', { x: 1380, duration: 0.6, ease: 'power2.out' }, 2.4)
        .to('[data-station-ring]', { rotation: 540, transformOrigin: '50% 50%', duration: 4 }, 2.4)
        .to('[data-orbit-ring]', { opacity: 0, duration: 0.3 }, 2.5)
        .to('[data-earth]', { x: 820, scale: 0.85, duration: 0.8 }, 2.5)
        .to(dock.state, { ...dock.vars, duration: 0.7, ease: 'power1.out' }, 2.6)
        .to('[data-craft-body]', { rotation: 0, duration: 0.4 }, 2.6)
        .to('[data-flame]', { scaleY: 0, duration: 0.15 }, 3.15)

      // ── 03b Inside the station: cabins → views → experiences ──
      const [views, experiences] = CHAPTER_AT.slice(4, 6)
      tl.to('[data-camera]', { scale: 3.5, opacity: 0, duration: 0.5, ease: 'power2.in' }, INTERIOR_IN)
        .to('[data-stars]', { opacity: 0.4, duration: 0.5 }, INTERIOR_IN)
        .fromTo('[data-interior]', { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.35 }, INTERIOR_IN + 0.3)
        // Cabins: objects drift in zero-g, Earth slides past the window
        .to('[data-float]', { y: -40, rotation: 14, transformOrigin: '50% 50%', duration: 1.1 }, INTERIOR_IN + 0.3)
        .to('[data-cabin-earth]', { y: -30, duration: 1.1 }, INTERIOR_IN + 0.3)
        // Views: crossfade, then sunrise brightens over the planet
        .to('[data-interior-art]:nth-child(1)', { autoAlpha: 0, y: -20, duration: 0.25 }, views - 0.2)
        .fromTo('[data-interior-art]:nth-child(2)', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.25 }, views - 0.2)
        .fromTo('[data-cupola-earth]', { y: 50 }, { y: -10, duration: 1 }, views - 0.2)
        .fromTo('[data-sunrise]', { opacity: 0.1 }, { opacity: 1, duration: 0.8 }, views)
        // Experiences: cards stagger in
        .to('[data-interior-art]:nth-child(2)', { autoAlpha: 0, y: -20, duration: 0.25 }, experiences - 0.2)
        .set('[data-interior-art]:nth-child(3)', { autoAlpha: 1 }, experiences - 0.2)
        .fromTo('[data-exp-card]', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.3 }, experiences - 0.15)
        // Back outside
        .to('[data-interior]', { autoAlpha: 0, scale: 0.92, duration: 0.25 }, INTERIOR_OUT)
        .to('[data-camera]', { scale: 1, opacity: 1, duration: 0.4, ease: 'power2.out' }, INTERIOR_OUT + 0.1)
        .to('[data-stars]', { opacity: 1, duration: 0.4 }, INTERIOR_OUT + 0.1)

      // ── 04 Return ──
      const descent = craftPath([{ x: 1380, y: 330 }, { x: 1250, y: 450 }, { x: 1000, y: 520 }], { curviness: 1 })
      tl.to('[data-craft]', { y: 330, duration: 0.25 }, RETURN - 0.15)
        .to('[data-craft-body]', { rotation: 180, duration: 0.25 }, RETURN - 0.15)
        .to('[data-station]', { x: OFFSTAGE_X, duration: 0.8, ease: 'power2.in' }, RETURN)
        .to('[data-earth]', { x: 1000, y: 1250, scale: 2.4, duration: 1, ease: 'power1.inOut' }, RETURN + 0.1)
        .to('[data-stars]', { yPercent: 0, duration: 1 }, RETURN + 0.1)
        .to(descent.state, { ...descent.vars, duration: 0.9, ease: 'power1.in' }, RETURN + 0.1)
        .to('[data-heat]', { opacity: 1, duration: 0.15 }, RETURN + 0.5)
        .to('[data-heat]', { opacity: 0, duration: 0.2 }, RETURN + 0.9)
        .to('[data-sky]', { opacity: 1, duration: 0.5 }, RETURN + 0.6)
        .to('[data-craft-body]', { rotation: 0, duration: 0.2 }, RETURN + 1)
        .to('[data-chute]', { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(1.6)' }, RETURN + 1.05)
        .to('[data-craft]', { y: 595, duration: 0.5, ease: 'power1.out' }, RETURN + 1.1)

      // ── Chapter copy + progress ──
      gsap.utils.toArray<HTMLElement>('[data-chapter]').forEach((el, i) => {
        if (i > 0) tl.fromTo(el, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.25 }, CHAPTER_AT[i])
        if (i < chapters.length - 1) tl.to(el, { autoAlpha: 0, y: -40, duration: 0.2 }, CHAPTER_AT[i + 1] - 0.2)
      })
      gsap.utils.toArray<HTMLElement>('[data-step]').forEach((el, i) => {
        const first = chapters.findIndex((c) => c.step === i)
        if (i > 0) tl.to(el, { opacity: 1, duration: 0.1 }, CHAPTER_AT[first])
      })
      tl.fromTo('[data-progress]', { scaleX: 0 }, { scaleX: 1, duration: tl.duration() }, 0)
    },
    { scope: root },
  )

  return (
    <section ref={root} id="journey" aria-label="The journey" className="relative h-svh overflow-hidden bg-neutral-950">
      {/* Stars (oversized so they can parallax) */}
      <div data-stars className="absolute inset-x-0 -top-[20%] h-[140%] will-change-transform">
        <Stars className="size-full" />
      </div>

      {/* Atmosphere tint, visible near the ground */}
      <div data-sky className="absolute inset-0 bg-linear-to-t from-sky-600/50 via-indigo-950/40 to-transparent" />

      {/* Scene: full-bleed on wide screens; above the copy on narrow ones */}
      <Scene
        className="absolute inset-x-0 top-16 bottom-[40%] size-auto sm:bottom-[28%] overflow-visible lg:inset-0 lg:size-full"
        viewBox={isWide ? '0 0 1600 900' : '420 80 1160 760'}
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Station interior (cabins / views / experiences), same footprint as the scene */}
      <div
        data-interior
        className="absolute inset-x-0 top-16 bottom-[40%] grid px-5 sm:bottom-[28%] sm:px-8 lg:top-24 lg:right-12 lg:bottom-16 lg:left-[40%]"
      >
        {interiorChapters.map((c) => (
          <div key={c.interior} data-interior-art className="col-start-1 row-start-1 flex min-h-0 items-center justify-center">
            <InteriorArt kind={c.interior!} className="max-h-full w-full max-w-3xl" />
          </div>
        ))}
      </div>

      {/* Progress steps */}
      <div className="absolute inset-x-0 top-0 px-4 pt-6 sm:px-6 sm:pt-8 lg:px-16">
        <ol className="mx-auto flex max-w-xl justify-between font-mono text-xs tracking-widest uppercase">
          {steps.map((step, i) => (
            <li key={step} data-step>
              <span className="text-indigo-300">0{i + 1}</span>
              <span className="hidden sm:inline"> {step}</span>
            </li>
          ))}
        </ol>
        <div className="mx-auto mt-3 h-px max-w-xl bg-white/10">
          <div data-progress className="h-full origin-left bg-indigo-400" />
        </div>
      </div>

      {/* Chapter copy */}
      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-neutral-950 via-neutral-950/90 to-transparent px-5 pt-16 pb-10 sm:px-8 lg:inset-y-0 lg:right-auto lg:flex lg:w-[38%] lg:items-center lg:bg-none lg:px-16">
        <div className="grid">
          {chapters.map((c) => (
            <article key={c.title} data-chapter className="col-start-1 row-start-1">
              <p className="font-mono text-xs tracking-[0.3em] text-indigo-300 uppercase">{eyebrow(c)}</p>
              <h2 className="mt-3 max-w-lg font-display text-3xl font-bold tracking-tight sm:text-5xl lg:mt-4 xl:text-6xl">
                {c.title}
              </h2>
              <p className="mt-3 max-w-sm text-neutral-400 sm:text-lg lg:mt-4">{c.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
