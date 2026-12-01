import { useRef } from 'react'
import { formatMoney } from '../../features/reserve/model/format'
import { RESERVE_SECTION_ID } from '../../features/reserve/ReserveSection'
import { gsap, useGSAP } from '../../lib/gsap'

/*
 * The three suite classes aboard Veyra Station. Names, sizes and per-guest prices mirror the
 * booking API's cabins (backend/src/db/seed.ts), so they match step 2 of the reservation form.
 * No checkout here — every card hands off to the reservation form.
 */

type Suite = {
  id: 'orbit-suite' | 'panorama-suite' | 'commander-suite'
  name: string
  guests: string
  sizeM2: number
  units: number
  windows: number
  pricePerGuestCents: number
  pitch: string
  features: string[]
}

const suites: Suite[] = [
  {
    id: 'orbit-suite',
    name: 'Orbit Suite',
    guests: 'For one',
    sizeM2: 12,
    units: 6,
    windows: 1,
    pricePerGuestCents: 395_000_00,
    pitch: 'A private room of your own, with the planet turning slowly past the window.',
    features: ['Earth-facing window', 'Sleep pod with circadian lighting', 'Private hygiene bay'],
  },
  {
    id: 'panorama-suite',
    name: 'Panorama Suite',
    guests: 'For two',
    sizeM2: 18,
    units: 4,
    windows: 2,
    pricePerGuestCents: 450_000_00,
    pitch: 'Built around a floor-to-ceiling window, for two people sharing the same view.',
    features: ['Floor-to-ceiling window', 'Twin sleep pods', 'Private hygiene bay and lounge'],
  },
  {
    id: 'commander-suite',
    name: 'Commander Suite',
    guests: 'Up to four',
    sizeM2: 32,
    units: 2,
    windows: 3,
    pricePerGuestCents: 520_000_00,
    pitch: 'The largest rooms aboard, for a family or a small party travelling together.',
    features: ['Dual panoramic windows', 'Private lounge and galley', 'Dedicated crew host'],
  },
]

const included = [
  'Two-week ground programme',
  'Launch, docking and return',
  'Seven nights aboard',
  'All meals in the galley',
  'Daily time in the Cupola',
]

export function Suites() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-suite]', {
          y: 40,
          opacity: 0,
          duration: 1.1,
          stagger: 0.15,
          ease: 'power3.out',
          scrollTrigger: { trigger: root.current, start: 'top 75%' },
        })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="suites" aria-labelledby="suites-title" className="px-5 py-24 sm:px-8 lg:py-32">
      <div className="mx-auto max-w-6xl">
        <p className="font-mono text-xs tracking-[0.3em] text-indigo-300 uppercase">The suites</p>
        <h2 id="suites-title" className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-6xl">
          Twelve suites. One view.
        </h2>
        <p className="mt-4 max-w-xl text-neutral-400 sm:text-lg">
          Every stay is the same seven nights aboard Veyra Station. Choose the room you come home to after a day above the world.
        </p>

        <ul className="mt-12 grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {suites.map((s) => (
            <li key={s.id} data-suite className="flex flex-col rounded-3xl border border-white/10 bg-neutral-900/60 p-6 sm:p-8">
              <SuiteArt windows={s.windows} sizeM2={s.sizeM2} />

              <div className="mt-6 flex items-baseline justify-between gap-4">
                {/* Smaller in the 3-column layout so "Commander Suite" stays on one line beside its size label. */}
                <h3 className="font-display text-2xl font-bold sm:text-3xl lg:text-xl xl:text-2xl">{s.name}</h3>
                <span className="font-mono text-xs whitespace-nowrap text-neutral-400">{s.sizeM2} m²</span>
              </div>
              <p className="mt-1 text-sm text-indigo-300">
                {s.guests} · {s.units} aboard
              </p>

              <p className="mt-6">
                <span className="text-sm text-neutral-400">from </span>
                <span className="font-display text-4xl font-bold tracking-tight">{formatMoney(s.pricePerGuestCents)}</span>
                <span className="block text-sm text-neutral-400">per guest · 7 nights</span>
              </p>

              <p className="mt-4 text-neutral-400">{s.pitch}</p>

              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {s.features.map((item) => (
                  <li key={item} className="flex gap-3">
                    <svg viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0 text-indigo-300" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="text-neutral-200">{item}</span>
                  </li>
                ))}
              </ul>

              <a
                href={`#${RESERVE_SECTION_ID}`}
                className="mt-8 rounded-full border border-white/20 px-6 py-3 text-center font-medium transition-colors hover:bg-white hover:text-neutral-950"
              >
                Reserve the {s.name}
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-10 rounded-3xl border border-white/10 px-6 py-6 sm:px-8">
          <p className="font-mono text-xs tracking-[0.3em] text-neutral-400 uppercase">Every stay includes</p>
          <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm text-neutral-200">
            {included.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-neutral-400">
            Prices exclude 8% launch taxes. Nothing is charged online — a reservation holds your suite, and your
            personal advisor arranges the rest.
          </p>
        </div>
      </div>
    </section>
  )
}

/** Floor-plan sketch: suite outline scaled by size, one porthole per window. */
function SuiteArt({ windows, sizeM2 }: { windows: number; sizeM2: number }) {
  const width = 60 + sizeM2 * 4.5
  const x = (240 - width) / 2
  return (
    <svg viewBox="0 0 240 90" className="h-20 w-full" aria-hidden>
      <rect x={x} y="18" width={width} height="54" rx="14" fill="none" stroke="#a5b4fc" strokeOpacity="0.45" />
      {Array.from({ length: windows }, (_, i) => {
        const cx = x + (width / (windows + 1)) * (i + 1)
        return (
          <g key={i}>
            <circle cx={cx} cy="45" r="13" fill="#0b1120" stroke="#e2e8f0" strokeOpacity="0.7" />
            <circle cx={cx + 3} cy="50" r="8" fill="#2563eb" opacity="0.8" />
          </g>
        )
      })}
    </svg>
  )
}
