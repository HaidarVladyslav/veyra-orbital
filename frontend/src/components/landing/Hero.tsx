import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../../lib/gsap'
import { disableSound, enableSound, isSoundAvailable, playPlanet, stopPlanet, type PlanetName } from '../../lib/planetSound'
import { setScrollLocked } from '../../lib/scroll'

const BRAND = 'VEYRA'

// Orbit rings, inner → outer: the four rocky planets in their familiar colours.
// size = ring diameter (vmin), duration = one revolution (s), planet = diameter (px)
const orbits: { name: PlanetName; source: string; size: number; duration: number; planet: number; globe: string; glow: string }[] = [
  {
    name: 'Mercury',
    source: 'ESA sonification',
    size: 34,
    duration: 18,
    planet: 8,
    globe: 'radial-gradient(circle at 32% 30%, #e5e7eb, #9ca3af 45%, #4b5563)',
    glow: 'rgb(156 163 175 / 0.55)',
  },
  {
    name: 'Venus',
    source: 'Synthesized',
    size: 56,
    duration: 32,
    planet: 12,
    globe: 'radial-gradient(circle at 32% 30%, #fef3c7, #e8c77a 45%, #a16207)',
    glow: 'rgb(232 199 122 / 0.6)',
  },
  {
    name: 'Earth',
    source: 'NASA radio recording',
    size: 82,
    duration: 48,
    planet: 13,
    globe:
      'radial-gradient(circle at 62% 58%, #4ade80 0 18%, transparent 20%), radial-gradient(circle at 30% 70%, #22c55e 0 12%, transparent 14%), radial-gradient(circle at 32% 30%, #bfdbfe, #3b82f6 45%, #1e3a8a)',
    glow: 'rgb(96 165 250 / 0.65)',
  },
  {
    name: 'Mars',
    source: 'Recorded on Mars',
    size: 112,
    duration: 70,
    planet: 10,
    globe: 'radial-gradient(circle at 32% 30%, #fdba74, #c1440e 50%, #7c2d12)',
    glow: 'rgb(234 88 12 / 0.55)',
  },
]

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const [introVisible, setIntroVisible] = useState(true)
  const spins = useRef<gsap.core.Tween[]>([])
  const hovered = useRef<number | null>(null)
  const heroActive = useRef(true)
  const [soundOn, setSoundOn] = useState(false)
  const [soundSupported] = useState(isSoundAvailable)

  useEffect(() => () => disableSound(), [])

  const toggleSound = async () => {
    if (soundOn) {
      disableSound()
      setSoundOn(false)
    } else {
      await enableSound()
      setSoundOn(true)
    }
  }

  // Name label for the hovered planet. Rendered on a layer above the headline so it is never covered.
  const [tip, setTip] = useState<{ i: number; x: number; y: number } | null>(null)
  const placeTip = (i: number, planet: HTMLElement) => {
    const r = planet.getBoundingClientRect()
    const s = root.current!.getBoundingClientRect()
    setTip({ i, x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top })
  }

  // Hovering a planet pauses its orbit, shows its name and plays its sound.
  const showPlanet = (i: number, planet: HTMLElement, pointerType: string) => {
    hovered.current = i
    // Mouse: loop while hovered. Touch: play once per tap.
    if (soundOn) playPlanet(orbits[i].name, { loop: pointerType === 'mouse' })
    spins.current[i]?.pause()
    placeTip(i, planet)
  }
  const hidePlanet = (i: number, pointerType: string) => {
    hovered.current = null
    setTip(null)
    if (pointerType !== 'touch') stopPlanet()
    if (heroActive.current) spins.current[i]?.play()
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(
        { motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' },
        (ctx) => {
          if (ctx.conditions?.reduce) {
            setIntroVisible(false)
            return
          }

          // Always start the intro at the top of the page
          history.scrollRestoration = 'manual'
          window.scrollTo(0, 0)
          setScrollLocked(true)

          const title = SplitText.create('[data-hero-title]', { type: 'chars', mask: 'chars' })

          // ── Intro → hero reveal (~3s total) ──
          const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
          tl.from('[data-intro-letter]', { yPercent: 110, stagger: 0.06, duration: 0.7 })
            .to('[data-intro-bar]', { scaleX: 1, duration: 0.8, ease: 'power2.inOut' }, 0.1)
            .to('[data-intro-letter]', { yPercent: -110, stagger: 0.03, duration: 0.4, ease: 'expo.in' }, 1)
            .to('[data-intro]', { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'expo.inOut' }, 1.4)
            .add(() => {
              setScrollLocked(false)
              setIntroVisible(false)
            })
            .from('[data-orbit]', { scale: 0.4, opacity: 0, stagger: 0.08, duration: 1.6 }, 1.7)
            .from('[data-glow]', { scale: 0.3, opacity: 0, duration: 1.6 }, 1.7)
            .from(title.chars, { yPercent: 120, rotate: 12, stagger: 0.035, duration: 1 }, 1.9)
            .from('[data-hero-fade]', { y: 24, opacity: 0, stagger: 0.1, duration: 0.8 }, 2.3)

          // ── Continuous orbit rotation, paused while the hero is off screen ──
          spins.current = gsap.utils
            .toArray<HTMLElement>('[data-orbit]')
            .map((el, i) => gsap.to(el, { rotate: i % 2 ? -360 : 360, duration: orbits[i].duration, repeat: -1, ease: 'none' }))
          ScrollTrigger.create({
            trigger: root.current,
            start: 'top bottom',
            end: 'bottom top',
            onToggle: (self) => {
              heroActive.current = self.isActive
              if (!self.isActive) stopPlanet()
              spins.current.forEach((t, i) => (self.isActive && hovered.current !== i ? t.play() : t.pause()))
            },
          })

          // ── Scroll-driven exit ──
          const exit = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
          gsap.to('[data-hero-content]', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: exit })
          gsap.to('[data-orbits-wrap]', { scale: 1.4, opacity: 0, ease: 'none', scrollTrigger: exit })

          // ── Mouse parallax on the orbit system (mouse/trackpad only, not touch) ──
          let onMove: ((e: PointerEvent) => void) | undefined
          if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            const xTo = gsap.quickTo('[data-orbits]', 'x', { duration: 1.2, ease: 'power3.out' })
            const yTo = gsap.quickTo('[data-orbits]', 'y', { duration: 1.2, ease: 'power3.out' })
            onMove = (e) => {
              xTo((e.clientX / window.innerWidth - 0.5) * -40)
              yTo((e.clientY / window.innerHeight - 0.5) * -40)
            }
            window.addEventListener('pointermove', onMove)
          }

          return () => {
            if (onMove) window.removeEventListener('pointermove', onMove)
            title.revert()
            setScrollLocked(false)
          }
        },
      )
    },
    { scope: root },
  )

  return (
    <section ref={root} className="relative h-svh min-h-[560px] overflow-hidden">
      {/* Intro curtain */}
      {introVisible && (
        <div
          data-intro
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-neutral-950"
          style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        >
          <div className="flex overflow-hidden font-display text-5xl font-bold tracking-[0.3em] sm:text-6xl md:text-8xl">
            {BRAND.split('').map((letter, i) => (
              <span key={i} data-intro-letter className="inline-block">
                {letter}
              </span>
            ))}
          </div>
          <div className="h-px w-48 bg-neutral-800">
            <div data-intro-bar className="h-full origin-left scale-x-0 bg-indigo-400" />
          </div>
        </div>
      )}

      {/* Sound toggle (off by default; browsers need a click before audio can play) */}
      {soundSupported && (
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundOn}
          className="absolute top-4 right-4 z-10 flex items-center gap-2 rounded-full border border-white/15 bg-neutral-950/60 px-3.5 py-2 text-xs text-neutral-300 backdrop-blur hover:border-white/30 hover:text-white sm:top-6 sm:right-6"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            {soundOn ? (
              <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
            ) : (
              <path d="M17 9l5 6M22 9l-5 6" />
            )}
          </svg>
          {soundOn ? 'Sound on · hover a planet' : 'Planet sounds'}
        </button>
      )}

      {/* Orbital background */}
      <div data-orbits-wrap className="pointer-events-none absolute inset-0">
        <div
          data-glow
          className="absolute top-1/2 left-1/2 size-[110vmin] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(79_70_229/0.35),transparent)]"
        />
        <div data-orbits className="absolute inset-0 grid place-items-center">
          {orbits.map((o, i) => (
            <div
              key={o.name}
              data-orbit
              className="relative col-start-1 row-start-1 rounded-full border border-white/10"
              style={{ width: `${o.size}vmin`, height: `${o.size}vmin` }}
            >
              {/* Larger invisible hit area around the planet */}
              <span
                aria-hidden
                className="group/planet pointer-events-auto absolute top-0 left-1/2 grid size-9 -translate-1/2 cursor-default place-items-center"
                onPointerEnter={(e) => showPlanet(i, e.currentTarget, e.pointerType)}
                // Mouse parallax still nudges the orbits while hovering; keep the label attached
                onPointerMove={(e) => placeTip(i, e.currentTarget)}
                onPointerLeave={(e) => hidePlanet(i, e.pointerType)}
              >
                <span
                  className="rounded-full transition-transform duration-300 group-hover/planet:scale-150 motion-reduce:transition-none"
                  style={{ width: o.planet, height: o.planet, background: o.globe, boxShadow: `0 0 16px 3px ${o.glow}` }}
                />
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Planet label (above the headline) */}
      {tip && (
        <div
          data-planet-label
          aria-hidden
          className="pointer-events-none absolute z-20 flex -translate-x-1/2 translate-y-4 flex-col items-center rounded-xl bg-neutral-900/90 px-2.5 py-1 text-center whitespace-nowrap ring-1 ring-white/15 backdrop-blur transition-opacity duration-200 starting:opacity-0"
          style={{ left: tip.x, top: tip.y }}
        >
          <span className="font-mono text-[11px] tracking-widest text-white uppercase">{orbits[tip.i].name}</span>
          {soundOn && (
            <span className="flex items-center gap-1 text-[10px] text-neutral-400">
              <span className="size-1.5 rounded-full bg-indigo-400 motion-safe:animate-pulse" />
              {orbits[tip.i].source}
            </span>
          )}
        </div>
      )}

      {/* Content */}
      <div className="pointer-events-none relative flex h-full items-center justify-center px-5 sm:px-8">
        <div data-hero-content className="text-center">
          <p data-hero-fade className="mb-6 font-mono text-xs tracking-[0.4em] text-indigo-300 uppercase">
            Veyra Orbital
          </p>
          <h1
            data-hero-title
            className="font-display text-[clamp(3rem,13vw,8rem)] leading-[0.95] font-bold tracking-tight"
          >
            Beyond orbit.
          </h1>
          <p data-hero-fade className="mx-auto mt-6 max-w-md text-base text-neutral-400 sm:text-lg md:text-xl">
            A placeholder tagline that tells visitors what this is in one line.
          </p>
          <div data-hero-fade className="pointer-events-auto mt-8 flex flex-wrap justify-center gap-3 sm:mt-10 sm:gap-4">
            <a href="#reserve" className="rounded-full bg-white px-6 py-3 font-medium text-neutral-950 hover:bg-indigo-100">
              Reserve a seat
            </a>
            <a href="#journey" className="rounded-full border border-white/20 px-6 py-3 font-medium hover:bg-white/5">
              Learn more
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
