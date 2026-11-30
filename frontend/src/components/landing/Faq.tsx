import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const faqs = [
  {
    q: 'When are the first flights?',
    a: 'Veyra Station welcomes its first guests in 2031. Departures leave every two weeks from 14 March to 15 August 2031, and every stay is seven nights aboard.',
  },
  {
    q: 'Do I need to be an astronaut?',
    a: 'No. Every stay begins with a two-week ground programme covering safety, moving in zero gravity and emergency drills. Our crew fly the vehicle and run the station; your only task is to enjoy the view.',
  },
  {
    q: 'What are the health requirements?',
    a: 'Guests must be 18 or older and pass an aviation-style medical. If you can comfortably handle a long-haul flight and a moderate fitness test, you are very likely to qualify. Our flight surgeons review every application individually.',
  },
  {
    q: 'How safe is it?',
    a: 'Launches use a crew-rated vehicle with a full launch-abort system, and the station is permanently crewed. The station holds a docked return vehicle with seats for everyone aboard, and we only launch when weather and every system are fully green.',
  },
  {
    q: 'What’s included in the price?',
    a: 'Your two-week ground programme, flight suit, launch, seven nights in your suite, all meals and the return home. Prices are per guest, plus 8% launch taxes. A guided spacewalk is an optional extra, quoted separately.',
  },
  {
    q: 'Can I travel with family or friends?',
    a: 'Yes. Panorama Suites host two guests and the Commander Suite hosts up to four. Choose your party size when you reserve and we will show the suites that fit.',
  },
  {
    q: 'How do I pay?',
    a: 'Nothing is charged online. A reservation holds your suite; your personal advisor then contacts you to arrange medical screening, answer questions and take a deposit.',
  },
  {
    q: 'Can I change or cancel my reservation?',
    a: 'Yes. You can move to a later departure at no charge until your ground programme begins. Cancellations before the deposit is paid are free.',
  },
]

export function Faq() {
  // Only one answer open at a time
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <section id="faq" aria-labelledby="faq-title" className="px-5 py-24 sm:px-8 lg:py-32">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="font-mono text-xs tracking-[0.3em] text-indigo-300 uppercase">FAQ</p>
          <h2 id="faq-title" className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Questions, answered.
          </h2>
          <p className="mt-4 text-neutral-400">
            Anything else? Write to our concierge at{' '}
            <a href="mailto:concierge@veyra.example" className="text-indigo-300 underline decoration-indigo-300/50 underline-offset-4 hover:decoration-indigo-300">
              concierge@veyra.example
            </a>
            .
          </p>
        </div>

        <div className="divide-y divide-white/10 border-y border-white/10">
          {faqs.map((f, i) => (
            <FaqItem
              key={f.q}
              question={f.q}
              answer={f.a}
              open={openIndex === i}
              onOpenChange={(open) => setOpenIndex(open ? i : null)}
            />
          ))}
        </div>
      </div>

      {/* Structured data so search engines can show these as rich results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }),
        }}
      />
    </section>
  )
}

const OPEN = { duration: 360, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
const CLOSE = { duration: 260, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' }

/**
 * Native <details>/<summary> (keyboard + screen-reader support for free),
 * with the height animated via the Web Animations API so it works in every browser.
 */
function FaqItem({
  question,
  answer,
  open,
  onOpenChange,
}: {
  question: string
  answer: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const details = useRef<HTMLDetailsElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLParagraphElement>(null)
  const anim = useRef<Animation | null>(null)
  const openRef = useRef(open)
  const mounted = useRef(false)

  // Animate whenever the controlled `open` state changes.
  useLayoutEffect(() => {
    openRef.current = open
    if (!mounted.current) {
      mounted.current = true
      return
    }
    const d = details.current!
    const b = body.current!
    // Read the current (possibly mid-animation) height before cancelling.
    const from = d.open ? b.getBoundingClientRect().height : 0
    anim.current?.cancel()
    anim.current = null
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (open) {
      d.open = true
      if (reduce) return
      anim.current = b.animate(
        [
          { height: `${from}px`, opacity: from ? 1 : 0 },
          { height: `${b.scrollHeight}px`, opacity: 1 },
        ],
        OPEN,
      )
      if (!from) text.current?.animate([{ transform: 'translateY(-8px)' }, { transform: 'none' }], OPEN)
    } else if (d.open) {
      if (reduce) {
        d.open = false
        return
      }
      const a = b.animate(
        [
          { height: `${from}px`, opacity: 1 },
          { height: '0px', opacity: 0 },
        ],
        { ...CLOSE, fill: 'forwards' },
      )
      a.onfinish = () => {
        d.open = false
        a.cancel()
      }
      anim.current = a
    }
  }, [open])

  // Keep state in sync when the browser opens it by itself (e.g. find-in-page).
  useEffect(() => {
    const d = details.current!
    const onToggle = () => {
      if (d.open && !openRef.current) onOpenChange(true)
    }
    d.addEventListener('toggle', onToggle)
    return () => d.removeEventListener('toggle', onToggle)
  }, [onOpenChange])

  return (
    <details ref={details}>
      <summary
        onClick={(e) => {
          e.preventDefault()
          onOpenChange(!open)
        }}
        className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left font-medium sm:text-lg [&::-webkit-details-marker]:hidden"
      >
        {question}
        <span
          aria-hidden
          className={`grid size-8 shrink-0 place-items-center rounded-full border text-neutral-400 transition-[rotate,border-color,color] duration-300 motion-reduce:transition-none ${
            open ? 'rotate-45 border-indigo-400/60 text-indigo-200' : 'border-white/15'
          }`}
        >
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M8 2v12M2 8h12" strokeLinecap="round" />
          </svg>
        </span>
      </summary>
      <div ref={body} className="overflow-hidden">
        <p ref={text} className="pb-6 text-neutral-400 sm:pr-14">
          {answer}
        </p>
      </div>
    </details>
  )
}
