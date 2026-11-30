import { useRef } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'

export function Hero() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      // Intro animation on load
      gsap.from('[data-hero-line]', { yPercent: 100, opacity: 0, stagger: 0.12, duration: 1, ease: 'power3.out' })

      // Scroll-driven: content drifts up and fades as you scroll past
      gsap.to('[data-hero-content]', {
        yPercent: -30,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} className="flex h-screen items-center justify-center px-6">
      <div data-hero-content className="text-center">
        <h1 className="overflow-hidden text-5xl font-bold tracking-tight md:text-8xl">
          <span data-hero-line className="block">Scroll-driven</span>
        </h1>
        <p className="mt-6 overflow-hidden text-lg text-neutral-400 md:text-2xl">
          <span data-hero-line className="block">React · Tailwind · GSAP · Lenis</span>
        </p>
      </div>
    </section>
  )
}
