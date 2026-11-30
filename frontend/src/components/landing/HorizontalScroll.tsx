import { useRef } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'

const panels = ['Design', 'Build', 'Animate', 'Ship']

export function HorizontalScroll() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const distance = () => track.current!.scrollWidth - window.innerWidth

      // Pin the section and translate the track horizontally as the user scrolls vertically
      gsap.to(track.current, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: root.current,
          pin: true,
          scrub: 1,
          end: () => `+=${distance()}`,
          invalidateOnRefresh: true,
        },
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} className="h-screen overflow-hidden">
      <div ref={track} className="flex h-full w-max">
        {panels.map((label, i) => (
          <div key={label} className="flex h-full w-screen items-center justify-center">
            <div className="text-center">
              <span className="font-mono text-sm text-neutral-500">0{i + 1}</span>
              <h2 className="text-6xl font-semibold md:text-9xl">{label}</h2>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
