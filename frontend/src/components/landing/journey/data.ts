export const steps = ['Launch', 'Orbit', 'Station', 'Return'] as const

export type InteriorKind = 'cabins' | 'views' | 'experiences'

export type Chapter = {
  /** Index into `steps` */
  step: number
  /** Sub-chapter label inside a step (e.g. Station · Cabins) */
  sub?: string
  /** Station interior illustration shown instead of the exterior scene */
  interior?: InteriorKind
  title: string
  body: string
}

export const chapters: Chapter[] = [
  {
    step: 0,
    title: 'Ignition.',
    body: 'Engines light, the pad falls away, and in under nine minutes the sky turns from blue to black.',
  },
  {
    step: 1,
    title: 'Weightless at 28,000 km/h.',
    body: 'Circle the planet every ninety minutes — sixteen sunrises a day.',
  },
  {
    step: 2,
    title: 'Dock with the station.',
    body: 'A gentle approach, a soft contact, and the hatch opens to your home for the next seven nights.',
  },
  {
    step: 2,
    sub: 'Suites',
    interior: 'cabins',
    title: 'A suite with a planet view.',
    body: 'Twelve private suites in three sizes, each with its own Earth-facing window, a sleep pod and lighting that follows your body clock.',
  },
  {
    step: 2,
    sub: 'Views',
    interior: 'views',
    title: 'The Cupola.',
    body: 'A seven-window observation dome. Watch dawn sweep across continents, sixteen times a day.',
  },
  {
    step: 2,
    sub: 'Experiences',
    interior: 'experiences',
    title: 'Days you can’t have on Earth.',
    body: 'Zero-g dining, orbital photography, time in the research lab — and, for those who choose it, a guided spacewalk.',
  },
  {
    step: 3,
    title: 'The way home.',
    body: 'After a week aboard: re-entry through a wall of fire, parachutes open, and a soft landing back on Earth.',
  },
]

export const eyebrow = (c: Chapter) => `0${c.step + 1} — ${steps[c.step]}${c.sub ? ` · ${c.sub}` : ''}`

// Deterministic star field (1600×1300 space)
export const STARS = (() => {
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return Array.from({ length: 180 }, () => ({
    x: rand() * 1600,
    y: rand() * 1300,
    r: rand() * 1.4 + 0.3,
    o: rand() * 0.7 + 0.2,
  }))
})()
