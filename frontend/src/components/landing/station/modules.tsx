import type { ReactNode } from 'react'
import { CabinArt, CupolaArt } from '../journey/Interior'

export type ModuleId = 'cabins' | 'cupola' | 'lab' | 'galley' | 'airlock' | 'dock' | 'solar'
type Vec3 = [number, number, number]

export type StationModule = {
  id: ModuleId
  label: string
  title: string
  blurb: string
  stats: string[]
  /** Hotspot / card anchor in station-local coordinates */
  anchor: Vec3
  /** Outward direction of the anchor, used to dim hotspots on the far side */
  normal: Vec3
  /** Hand-picked viewing angle (radians) used when the module is chosen from the list */
  view: { yaw: number; pitch: number }
}

export const MODULES: StationModule[] = [
  {
    id: 'cabins',
    label: 'Suites',
    title: 'Habitat ring',
    blurb: 'Twelve private suites in three sizes on a slowly spinning ring — gentle artificial gravity for a proper night’s sleep.',
    stats: ['12 suites', '12–32 m²', 'Earth-facing windows'],
    anchor: [0, 2.85, 0],
    normal: [0, 1, 0],
    view: { yaw: 0.9, pitch: 0.55 },
  },
  {
    id: 'cupola',
    label: 'Cupola',
    title: 'The Cupola',
    blurb: 'A seven-window dome pointed straight at Earth. The best seat in orbit, day or night.',
    stats: ['7 windows', '360° panorama', '16 sunrises a day'],
    anchor: [0.6, -1.3, 0],
    normal: [0, -1, 0],
    view: { yaw: 0.6, pitch: -0.45 },
  },
  {
    id: 'lab',
    label: 'Lab',
    title: 'Research lab',
    blurb: 'Work alongside the crew on live microgravity experiments — from crystal growth to plant biology.',
    stats: ['40+ experiments', 'Crew-guided', 'Daily sessions'],
    anchor: [1.9, 0, 2.9],
    normal: [0, 0, 1],
    view: { yaw: -0.45, pitch: 0.3 },
  },
  {
    id: 'galley',
    label: 'Galley',
    title: 'Galley & lounge',
    blurb: 'Chef-prepared meals that float, served beside a panoramic window onto the planet.',
    stats: ['3 meals a day', 'Zero-g bar', 'Panoramic window'],
    anchor: [-1.9, 0, 2.6],
    normal: [0, 0, 1],
    view: { yaw: 0.45, pitch: 0.3 },
  },
  {
    id: 'airlock',
    label: 'Airlock',
    title: 'Spacewalk airlock',
    blurb: 'For guests who choose it: suit up, depressurise and step outside, tethered to the station with a certified guide.',
    stats: ['Optional extra', 'Certified guide', 'Custom-fit suit'],
    anchor: [-1.9, 0, -1.6],
    normal: [0, 0, -1],
    view: { yaw: Math.PI - 0.45, pitch: 0.3 },
  },
  {
    id: 'dock',
    label: 'Docking port',
    title: 'Docking port',
    blurb: 'Where your capsule arrives — and where the journey home begins.',
    stats: ['Soft-capture system', '2 ports', 'Pressurised hatch'],
    anchor: [1.9, 0, -2.3],
    normal: [0, 0, -1],
    view: { yaw: Math.PI + 0.45, pitch: 0.3 },
  },
  {
    id: 'solar',
    label: 'Solar arrays',
    title: 'Solar arrays',
    blurb: 'Four sun-tracking wings power everything on board, from suite lighting to the lab.',
    stats: ['120 kW', 'Sun-tracking', '4 wings'],
    anchor: [5.3, 1.8, 0],
    normal: [0, 0, 1],
    view: { yaw: 0.25, pitch: 0.15 },
  },
]

export const moduleById = (id: ModuleId) => MODULES.find((m) => m.id === id)!

const glyph = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" className="size-14 text-indigo-200" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
)

const glyphs: Partial<Record<ModuleId, ReactNode>> = {
  lab: glyph(<><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" /><path d="M7.5 15h9" /></>),
  galley: glyph(<><path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4" /><path d="M17 3c-2 0-3 2-3 5s1 4 3 4v9" /></>),
  airlock: glyph(<><circle cx="12" cy="11" r="7" /><path d="M8.5 11a3.5 3.5 0 0 1 7 0" /><path d="M7 20h10" /></>),
  dock: glyph(<><path d="M12 2c3 2 4 6 4 10v4H8v-4c0-4 1-8 4-10z" /><circle cx="12" cy="9" r="1.5" /><path d="M8 14l-3 4h3M16 14l3 4h-3M10 19l2 3 2-3" /></>),
  solar: glyph(<><rect x="3" y="6" width="18" height="10" rx="1" /><path d="M9 6v10M15 6v10M3 11h18M12 16v4M8 20h8" /></>),
}

/** Small picture at the top of the preview card */
export function ModulePreview({ id }: { id: ModuleId }) {
  if (id === 'cabins') return <CabinArt className="size-full" />
  if (id === 'cupola') return <CupolaArt className="size-full" />
  return (
    <div className="flex size-full items-center justify-center bg-[radial-gradient(circle_at_50%_120%,rgb(79_70_229/0.5),transparent_70%)]">
      {glyphs[id]}
    </div>
  )
}
