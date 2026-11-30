import { useRef, useState } from 'react'
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../../lib/gsap'
import { setScrollLocked } from '../../lib/scroll'

const BRAND = 'VEYRA'

// Orbit rings: size (vmin), spin duration (s), planet size (px)
const orbits = [
  { size: 34, duration: 18, planet: 8 },
  { size: 56, duration: 32, planet: 12 },
  { size: 82, duration: 48, planet: 6 },
  { size: 112, duration: 70, planet: 10 },
]

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const [introVisible, setIntroVisible] = useState(true)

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
          const spins = gsap.utils
            .toArray<HTMLElement>('[data-orbit]')
            .map((el, i) => gsap.to(el, { rotate: i % 2 ? -360 : 360, duration: orbits[i].duration, repeat: -1, ease: 'none' }))
          ScrollTrigger.create({
            trigger: root.current,
            start: 'top bottom',
            end: 'bottom top',
            onToggle: (self) => spins.forEach((t) => (self.isActive ? t.play() : t.pause())),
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

      {/* Orbital background */}
      <div data-orbits-wrap className="pointer-events-none absolute inset-0">
        <div
          data-glow
          className="absolute top-1/2 left-1/2 size-[110vmin] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(79_70_229/0.35),transparent)]"
        />
        <div data-orbits className="absolute inset-0 grid place-items-center">
          {orbits.map((o, i) => (
            <div
              key={i}
              data-orbit
              className="relative col-start-1 row-start-1 rounded-full border border-white/10"
              style={{ width: `${o.size}vmin`, height: `${o.size}vmin` }}
            >
              <span
                className="absolute top-0 left-1/2 -translate-1/2 rounded-full bg-indigo-300 shadow-[0_0_20px_4px] shadow-indigo-400/60"
                style={{ width: o.planet, height: o.planet }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="relative flex h-full items-center justify-center px-5 sm:px-8">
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
          <div data-hero-fade className="mt-8 flex flex-wrap justify-center gap-3 sm:mt-10 sm:gap-4">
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
