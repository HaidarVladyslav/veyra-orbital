import { useRef } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'

const features = [
  { title: 'Scrubbed timelines', body: 'Tie animation progress directly to scroll position.' },
  { title: 'Pinning', body: 'Hold a section in place while its content animates.' },
  { title: 'Reveals', body: 'Bring elements in as they enter the viewport.' },
]

export function Features() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('[data-feature]').forEach((el) => {
          gsap.from(el, {
            y: 80,
            opacity: 0,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 85%' },
          })
        })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} className="mx-auto grid max-w-5xl gap-6 px-5 py-24 sm:px-8 md:grid-cols-3 md:py-32">
      {features.map((f) => (
        <article key={f.title} data-feature className="rounded-2xl border border-neutral-800 bg-neutral-900 p-8">
          <h3 className="text-xl font-semibold">{f.title}</h3>
          <p className="mt-3 text-neutral-400">{f.body}</p>
        </article>
      ))}
    </section>
  )
}
