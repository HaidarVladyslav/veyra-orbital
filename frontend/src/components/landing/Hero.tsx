import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../../lib/gsap'
import { disableSound, enableSound, isSoundAvailable, setEarthPlaying } from '../../lib/earthSound'
import { setScrollLocked } from '../../lib/scroll'

const BRAND = 'VEYRA'

// Rings around Earth. The station rides the inner ring; the outer one is a faint guide.
// size = ring diameter (vmin), duration = one revolution (s)
const rings = [
  { size: 70, duration: 90, station: true },
  { size: 104, duration: 200, station: false },
] as const

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const [introVisible, setIntroVisible] = useState(true)
  const spins = useRef<gsap.core.Tween[]>([])
  const heroActive = useRef(true)
  const stationHovered = useRef(false)
  const [soundOn, setSoundOn] = useState(false)
  const soundOnRef = useRef(false)
  const [soundSupported] = useState(isSoundAvailable)

  useEffect(() => () => disableSound(), [])

  const toggleSound = async () => {
    if (soundOn) {
      disableSound()
      soundOnRef.current = false
      setSoundOn(false)
    } else {
      soundOnRef.current = true
      setSoundOn(true)
      await enableSound()
    }
  }

  // Station label, rendered above the headline so it is never covered.
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null)
  const placeTip = (station: HTMLElement) => {
    const r = station.getBoundingClientRect()
    const s = root.current!.getBoundingClientRect()
    setTip({ x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top })
  }
  // Hovering the station pauses its orbit and names it.
  const showStation = (station: HTMLElement) => {
    stationHovered.current = true
    spins.current[0]?.pause()
    placeTip(station)
  }
  const hideStation = () => {
    stationHovered.current = false
    setTip(null)
    if (heroActive.current) spins.current[0]?.play()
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

          const title = SplitText.create('[data-hero-title]', { type: 'words,chars', mask: 'chars' }) // words keep lines from breaking mid-word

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
            .from('[data-earth]', { scale: 0.6, opacity: 0, duration: 2 }, 1.6)
            .from('[data-orbit]', { scale: 0.5, opacity: 0, stagger: 0.12, duration: 1.8 }, 1.8)
            .from('[data-glow]', { scale: 0.3, opacity: 0, duration: 1.8 }, 1.6)
            .from(title.chars, { yPercent: 120, rotate: 12, stagger: 0.035, duration: 1 }, 1.9)
            .from('[data-hero-fade]', { y: 24, opacity: 0, stagger: 0.1, duration: 0.8 }, 2.3)

          // ── Slow, continuous orbits, paused while the hero is off screen ──
          spins.current = gsap.utils
            .toArray<HTMLElement>('[data-orbit]')
            .map((el, i) => gsap.to(el, { rotate: i % 2 ? -360 : 360, duration: rings[i].duration, repeat: -1, ease: 'none' }))
          ScrollTrigger.create({
            trigger: root.current,
            start: 'top bottom',
            end: 'bottom top',
            onToggle: (self) => {
              heroActive.current = self.isActive
              if (soundOnRef.current) setEarthPlaying(self.isActive)
              spins.current.forEach((t, i) => (self.isActive && !(i === 0 && stationHovered.current) ? t.play() : t.pause()))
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
            {soundOn ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
          </svg>
          {soundOn ? 'Sound on · Earth’s radio chorus' : 'Listen to Earth'}
        </button>
      )}

      {/* Earth with Veyra Station in orbit */}
      <div data-orbits-wrap className="pointer-events-none absolute inset-0">
        <div
          data-glow
          className="absolute top-1/2 left-1/2 size-[110vmin] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(59_130_246/0.22),transparent)]"
        />
        <div data-orbits className="absolute inset-0 grid place-items-center">
          {/* Earth: mostly night side, lit limb at the upper left, thin atmosphere */}
          <div
            data-earth
            className="col-start-1 row-start-1 size-[38vmin] rounded-full opacity-90"
            style={{
              background:
                'radial-gradient(circle at 30% 26%, #3b82f6 0%, #1e3a8a 22%, #0b1a3a 48%, #030712 78%)',
              boxShadow: '0 0 70px 4px rgb(96 165 250 / 0.28), inset 6px 8px 22px rgb(147 197 253 / 0.35)',
            }}
          />
          {rings.map((ring) => (
            <div
              key={ring.size}
              data-orbit
              className={`relative col-start-1 row-start-1 rounded-full border ${ring.station ? 'border-white/15' : 'border-dashed border-white/[0.07]'}`}
              style={{ width: `${ring.size}vmin`, height: `${ring.size}vmin` }}
            >
              {ring.station && (
                // Larger invisible hit area around the station
                <span
                  aria-hidden
                  className="group/station pointer-events-auto absolute top-0 left-1/2 grid size-12 -translate-1/2 cursor-default place-items-center"
                  onPointerEnter={(e) => showStation(e.currentTarget)}
                  onPointerMove={(e) => placeTip(e.currentTarget)}
                  onPointerLeave={hideStation}
                >
                  <StationGlyph />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Station label (above the headline) */}
      {tip && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-20 flex -translate-x-1/2 translate-y-6 flex-col items-center rounded-xl bg-neutral-900/90 px-2.5 py-1 text-center whitespace-nowrap ring-1 ring-white/15 backdrop-blur transition-opacity duration-200 starting:opacity-0"
          style={{ left: tip.x, top: tip.y }}
        >
          <span className="font-mono text-[11px] tracking-widest text-white uppercase">Veyra Station</span>
          <span className="text-[10px] text-neutral-400">400 km above Earth</span>
        </div>
      )}

      {/* Content */}
      <div className="pointer-events-none relative flex h-full items-center justify-center px-5 sm:px-8">
        <div data-hero-content className="text-center">
          <p data-hero-fade className="mb-6 font-mono text-[11px] tracking-[0.25em] text-indigo-300 uppercase sm:text-xs sm:tracking-[0.4em]">
            Veyra Orbital · First flights 2031
          </p>
          <h1
            data-hero-title
            className="mx-auto max-w-[14ch] font-display text-[clamp(2.75rem,10vw,7rem)] leading-[0.95] font-bold tracking-tight"
          >
            A week above the world.
          </h1>
          <p data-hero-fade className="mx-auto mt-6 max-w-lg text-base text-neutral-300 sm:text-lg md:text-xl">
            Seven nights aboard Veyra Station, a private station in low Earth orbit. Twelve suites, sixteen sunrises a day.
          </p>
          <div data-hero-fade className="pointer-events-auto mt-8 flex flex-wrap justify-center gap-3 sm:mt-10 sm:gap-4">
            <a href="#reserve" className="rounded-full bg-white px-6 py-3 font-medium text-neutral-950 hover:bg-indigo-100">
              Reserve your week
            </a>
            <a href="#journey" className="rounded-full border border-white/20 px-6 py-3 font-medium hover:bg-white/5">
              See the journey
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Tiny Veyra Station: central module, habitat ring and two solar wings. */
function StationGlyph() {
  return (
    <svg
      viewBox="-24 -12 48 24"
      className="w-9 drop-shadow-[0_0_8px_rgb(165_180_252/0.7)] transition-transform duration-300 group-hover/station:scale-150 motion-reduce:transition-none"
    >
      <rect x="-23" y="-4" width="13" height="8" rx="1" fill="#3b82f6" />
      <rect x="10" y="-4" width="13" height="8" rx="1" fill="#3b82f6" />
      <path d="M-10 0h20" stroke="#cbd5e1" strokeWidth="1.2" />
      <circle r="6.5" fill="none" stroke="#e2e8f0" strokeWidth="1.6" />
      <rect x="-3" y="-3" width="6" height="6" rx="1.5" fill="#f8fafc" />
    </svg>
  )
}
