import { useId, type ReactNode } from 'react'
import type { InteriorKind } from './data'

/*
 * Station interior illustrations (800×600 space). Elements tagged with data-*
 * attributes are animated by JourneyAnimated; the static journey renders them as-is.
 */

export function InteriorArt({ kind, className }: { kind: InteriorKind; className?: string }) {
  if (kind === 'cabins') return <CabinArt className={className} />
  if (kind === 'views') return <CupolaArt className={className} />
  return <ExperienceCards className={className} />
}

const SMALL_STARS = [
  [430, 150], [470, 210], [520, 140], [610, 180], [660, 230], [690, 160], [450, 300], [700, 300], [560, 120],
] as const

export function CabinArt({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-earth`} cx="40%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="50%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#172554" />
        </radialGradient>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#0b0b1a" />
        </linearGradient>
        <clipPath id={`${id}-window`}>
          <circle cx="560" cy="270" r="140" />
        </clipPath>
      </defs>

      {/* Cabin shell */}
      <rect x="40" y="60" width="720" height="480" rx="80" fill={`url(#${id}-wall)`} stroke="#ffffff1a" strokeWidth="2" />
      <rect x="140" y="92" width="520" height="6" rx="3" fill="#818cf8" opacity="0.6" />

      {/* Window onto Earth */}
      <circle cx="560" cy="270" r="158" fill="#0f0f24" stroke="#ffffff14" strokeWidth="2" />
      <g clipPath={`url(#${id}-window)`}>
        <rect x="410" y="120" width="300" height="300" fill="#020617" />
        {SMALL_STARS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.6" fill="white" opacity="0.7" />
        ))}
        <g data-cabin-earth>
          <circle cx="560" cy="560" r="250" fill="#7dd3fc" opacity="0.25" />
          <circle cx="560" cy="570" r="240" fill={`url(#${id}-earth)`} />
          <path d="M470 370 q30 -25 70 -5 q15 25 -25 35 q-40 5 -45 -30z" fill="#34d399" opacity="0.5" />
        </g>
      </g>
      <circle cx="560" cy="270" r="140" fill="none" stroke="#a5b4fc" strokeOpacity="0.45" strokeWidth="5" />

      {/* Sleep pod */}
      <rect x="80" y="370" width="340" height="120" rx="44" fill="#1e1b4b" stroke="#ffffff14" strokeWidth="2" />
      <rect x="100" y="392" width="300" height="70" rx="30" fill="#312e81" />
      <rect x="112" y="402" width="74" height="50" rx="18" fill="#c7d2fe" opacity="0.85" />
      <rect x="200" y="400" width="186" height="54" rx="22" fill="#4338ca" opacity="0.7" />

      {/* Handrail + panel */}
      <path d="M90 300 h130" stroke="#94a3b8" strokeWidth="7" strokeLinecap="round" />
      <rect x="250" y="150" width="120" height="76" rx="12" fill="#0b1224" stroke="#6366f1" strokeOpacity="0.6" />
      <path d="M266 196 l22 -18 l20 12 l24 -24 l22 14" fill="none" stroke="#818cf8" strokeWidth="3" />

      {/* Floating objects (zero-g) */}
      <g data-float>
        <rect x="150" y="215" width="58" height="42" rx="6" fill="#f97316" transform="rotate(-18 179 236)" />
        <circle cx="300" cy="300" r="11" fill="#fde68a" />
        <rect x="330" y="252" width="16" height="30" rx="6" fill="#e2e8f0" transform="rotate(30 338 267)" />
      </g>
    </svg>
  )
}

export function CupolaArt({ className }: { className?: string }) {
  const id = useId()
  const spokes = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6
    return `M${400 + Math.cos(a) * 100} ${300 + Math.sin(a) * 100} L${400 + Math.cos(a) * 240} ${300 + Math.sin(a) * 240}`
  }).join(' ')

  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-earth`} cx="45%" cy="10%" r="80%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="45%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#172554" />
        </radialGradient>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="35%" stopColor="#fb923c" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-dome`}>
          <circle cx="400" cy="300" r="240" />
        </clipPath>
      </defs>

      <circle cx="400" cy="300" r="270" fill="#111827" stroke="#ffffff1a" strokeWidth="2" />
      <g clipPath={`url(#${id}-dome)`}>
        <rect x="150" y="50" width="500" height="500" fill="#020617" />
        {SMALL_STARS.map(([x, y], i) => (
          <circle key={i} cx={x - 160} cy={y - 40} r="1.6" fill="white" opacity="0.7" />
        ))}
        <g data-cupola-earth>
          <circle cx="400" cy="860" r="560" fill="#7dd3fc" opacity="0.2" />
          <circle cx="400" cy="870" r="550" fill={`url(#${id}-earth)`} />
          <path d="M240 420 q60 -40 130 -10 q30 40 -40 60 q-80 10 -90 -50z" fill="#34d399" opacity="0.45" />
          <path d="M470 360 q50 -15 90 15 q-10 35 -60 30 q-40 -10 -30 -45z" fill="#34d399" opacity="0.45" />
          <ellipse data-sunrise cx="250" cy="322" rx="260" ry="70" fill={`url(#${id}-sun)`} />
        </g>
      </g>

      {/* Window frames */}
      <g fill="none" stroke="#475569">
        <circle cx="400" cy="300" r="100" strokeWidth="12" />
        <path d={spokes} strokeWidth="12" />
        <circle cx="400" cy="300" r="240" strokeWidth="18" />
      </g>
      <circle cx="400" cy="300" r="100" fill="none" stroke="#a5b4fc" strokeOpacity="0.25" strokeWidth="2" />
    </svg>
  )
}

const icon = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" className="size-6 text-indigo-300" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
)

const experiences = [
  {
    title: 'Optional spacewalk',
    body: 'An optional step outside with a certified guide, tethered above the planet.',
    icon: icon(<><circle cx="12" cy="11" r="7" /><path d="M8.5 11a3.5 3.5 0 0 1 7 0" /><path d="M7 20h10" /></>),
  },
  {
    title: 'Zero-g dining',
    body: 'Chef-prepared meals that float — and a view no restaurant can match.',
    icon: icon(<><path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4" /><path d="M17 3c-2 0-3 2-3 5s1 4 3 4v9" /></>),
  },
  {
    title: 'Earth photography',
    body: 'Shoot auroras, storms and city lights from the Cupola.',
    icon: icon(<><rect x="3" y="7" width="18" height="13" rx="2" /><circle cx="12" cy="13.5" r="3.5" /><path d="M8 7l1.5-3h5L16 7" /></>),
  },
  {
    title: 'Research lab',
    body: 'Join live microgravity experiments with the station crew.',
    icon: icon(<><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" /><path d="M7.5 15h9" /></>),
  },
]

function ExperienceCards({ className }: { className?: string }) {
  return (
    <ul className={`grid grid-cols-2 content-center gap-3 sm:gap-4 ${className ?? ''}`}>
      {experiences.map((e) => (
        <li key={e.title} data-exp-card className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-6">
          {e.icon}
          <h3 className="mt-3 font-display text-base font-semibold sm:text-xl">{e.title}</h3>
          <p className="mt-2 hidden text-sm text-neutral-400 sm:block">{e.body}</p>
        </li>
      ))}
    </ul>
  )
}
