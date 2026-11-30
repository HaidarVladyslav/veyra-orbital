import { useRef } from 'react'
import { formatMoney } from '../../features/reserve/model/format'
import { RESERVE_SECTION_ID } from '../../features/reserve/ReserveSection'
import { gsap, useGSAP } from '../../lib/gsap'

/*
 * Three mission tiers, mirroring the booking API's mission templates
 * (backend/src/db/seed.ts). "From" = cheapest cabin (Orbital Pod, $250k) × mission price factor.
 * No checkout here — every tier hands off to the Reserve a seat form.
 */

type Tier = {
  id: 'aurora' | 'meridian' | 'selene'
  name: string
  destination: string
  days: number
  fromCents: number
  pitch: string
  includes: string[]
  featured?: boolean
}

const tiers: Tier[] = [
  {
    id: 'aurora',
    name: 'Aurora',
    destination: 'Low Earth Orbit',
    days: 3,
    fromCents: 250_000_00,
    pitch: 'Your first taste of space: launch, three days of weightlessness and the planet turning below.',
    includes: ['2-week ground training', '48 sunrises in orbit', 'Cupola viewing sessions', 'Orbital Pod cabin'],
  },
  {
    id: 'meridian',
    name: 'Meridian',
    destination: 'Orbital Station Nexa-1',
    days: 7,
    fromCents: 400_000_00,
    pitch: 'A full week aboard the station — your own cabin on the habitat ring and days you can’t have on Earth.',
    includes: ['Everything in Aurora', 'Docking & 6 nights aboard', 'Zero-g dining in the galley', 'Research lab session'],
    featured: true,
  },
  {
    id: 'selene',
    name: 'Selene',
    destination: 'Lunar Flyby',
    days: 10,
    fromCents: 600_000_00,
    pitch: 'Swing around the Moon on a free-return trajectory and watch the Earth rise over the lunar horizon.',
    includes: ['Everything in Meridian', 'Far-side lunar flyby', 'Earthrise from 380,000 km', 'Dedicated crew host'],
  },
]

export function MissionTiers() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-tier]', {
          y: 60,
          opacity: 0,
          duration: 0.9,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: { trigger: root.current, start: 'top 75%' },
        })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="missions" aria-labelledby="missions-title" className="px-5 py-24 sm:px-8 lg:py-32">
      <div className="mx-auto max-w-6xl">
        <p className="font-mono text-xs tracking-[0.3em] text-indigo-300 uppercase">Missions</p>
        <h2 id="missions-title" className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-6xl">
          Choose your mission.
        </h2>
        <p className="mt-4 max-w-xl text-neutral-400 sm:text-lg">
          Three ways to leave the planet. Prices are per guest and include training, launch and return.
        </p>

        <ul className="mt-12 grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {tiers.map((t) => (
            <li
              key={t.id}
              data-tier
              className={`relative flex flex-col rounded-3xl border p-6 sm:p-8 ${
                t.featured
                  ? 'border-indigo-400/60 bg-linear-to-b from-indigo-500/15 to-neutral-900 shadow-[0_0_60px_-15px] shadow-indigo-500/50'
                  : 'border-white/10 bg-neutral-900/60'
              }`}
            >
              {t.featured && (
                <span className="absolute -top-3 left-6 rounded-full bg-indigo-400 px-3 py-1 font-mono text-[11px] font-medium tracking-widest text-neutral-950 uppercase sm:left-8">
                  Most popular
                </span>
              )}

              <TierArt id={t.id} />

              <div className="mt-6 flex items-baseline justify-between gap-4">
                <h3 className="font-display text-3xl font-bold">{t.name}</h3>
                <span className="font-mono text-xs whitespace-nowrap text-neutral-400">{t.days} days</span>
              </div>
              <p className="mt-1 text-sm text-indigo-300">{t.destination}</p>

              <p className="mt-6">
                <span className="text-sm text-neutral-400">from </span>
                <span className="font-display text-4xl font-bold tracking-tight">{formatMoney(t.fromCents)}</span>
                <span className="text-sm text-neutral-400"> / guest</span>
              </p>

              <p className="mt-4 text-neutral-400">{t.pitch}</p>

              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {t.includes.map((item) => (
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
                className={`mt-8 rounded-full px-6 py-3 text-center font-medium transition-colors ${
                  t.featured
                    ? 'bg-white text-neutral-950 hover:bg-indigo-100'
                    : 'border border-white/20 hover:bg-white/5'
                }`}
              >
                Reserve {t.name}
                <span className="sr-only"> — {t.destination}</span>
              </a>
            </li>
          ))}
        </ul>

        <p className="mt-8 text-center text-sm text-neutral-500">
          No payment is taken online — reserving holds your seat and a mission advisor will be in touch.
        </p>
      </div>
    </section>
  )
}

/** Small trajectory diagram per tier. */
function TierArt({ id }: { id: Tier['id'] }) {
  return (
    <svg viewBox="0 0 240 90" className="h-20 w-full" aria-hidden>
      <defs>
        <radialGradient id={`tier-earth-${id}`} cx="35%" cy="30%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="60%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#172554" />
        </radialGradient>
      </defs>
      {id === 'aurora' && (
        <>
          <ellipse cx="120" cy="45" rx="62" ry="20" fill="none" stroke="#a5b4fc" strokeOpacity="0.5" strokeDasharray="3 5" />
          <circle cx="120" cy="45" r="26" fill={`url(#tier-earth-${id})`} />
          <circle cx="178" cy="52" r="3.5" fill="#f8fafc" />
        </>
      )}
      {id === 'meridian' && (
        <>
          <ellipse cx="100" cy="45" rx="70" ry="26" fill="none" stroke="#a5b4fc" strokeOpacity="0.5" strokeDasharray="3 5" />
          <circle cx="100" cy="45" r="26" fill={`url(#tier-earth-${id})`} />
          <g transform="translate(168 30)">
            <rect x="-14" y="-3" width="10" height="6" fill="#3b82f6" />
            <rect x="4" y="-3" width="10" height="6" fill="#3b82f6" />
            <rect x="-4" y="-4" width="8" height="8" rx="2" fill="#e2e8f0" />
          </g>
        </>
      )}
      {id === 'selene' && (
        <>
          <path
            d="M48 45 C 48 15, 120 20, 175 30 C 205 36, 210 54, 175 60 C 120 70, 48 75, 48 45 Z"
            fill="none"
            stroke="#a5b4fc"
            strokeOpacity="0.5"
            strokeDasharray="3 5"
          />
          <circle cx="60" cy="45" r="24" fill={`url(#tier-earth-${id})`} />
          <circle cx="195" cy="45" r="11" fill="#cbd5e1" />
          <circle cx="191" cy="42" r="2.5" fill="#94a3b8" />
          <circle cx="198" cy="49" r="1.8" fill="#94a3b8" />
        </>
      )}
    </svg>
  )
}
