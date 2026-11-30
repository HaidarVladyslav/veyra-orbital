export const chapters = [
  {
    step: 'Launch',
    title: 'Ignition.',
    body: 'Engines light, the pad falls away, and in under nine minutes the sky turns from blue to black.',
  },
  {
    step: 'Orbit',
    title: 'Weightless at 28,000 km/h.',
    body: 'Circle the planet every ninety minutes — sixteen sunrises a day.',
  },
  {
    step: 'Station',
    title: 'Dock with the station.',
    body: 'A gentle approach, a soft contact, and the hatch opens to your home above the world.',
  },
  {
    step: 'Return',
    title: 'The way home.',
    body: 'Re-entry through a wall of fire, parachutes open, and a soft landing back on Earth.',
  },
] as const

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
