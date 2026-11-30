import { useId, type ComponentProps } from 'react'
import { STARS } from './data'

/*
 * Scene objects are drawn centred on (0,0) and placed in a 1600×900 space.
 * The animated journey positions them with GSAP; the static (reduced-motion)
 * journey passes a fixed `pose` instead.
 */
export type Pose = {
  earth: [x: number, y: number, scale: number]
  craft: [x: number, y: number, rotation: number]
  station?: [x: number, y: number]
  flame?: number
  chute?: boolean
  orbitRing?: boolean
}

type SceneProps = Omit<ComponentProps<'svg'>, 'children'> & { pose?: Pose }

export function Scene({ pose, ...svgProps }: SceneProps) {
  const id = useId()
  const ref = (name: string) => `${id}-${name}`

  return (
    <svg aria-hidden {...svgProps}>
      <defs>
        <radialGradient id={ref('earth')} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="45%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#172554" />
        </radialGradient>
        {/* Atmosphere: a gradient ring instead of a blur filter (much cheaper to repaint) */}
        <radialGradient id={ref('atmo')}>
          <stop offset="85%" stopColor="#7dd3fc" stopOpacity="0" />
          <stop offset="88%" stopColor="#7dd3fc" stopOpacity="0.3" />
          <stop offset="96%" stopColor="#7dd3fc" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ref('heat')}>
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f97316" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
        <clipPath id={ref('clip')}>
          <circle r="260" />
        </clipPath>
      </defs>

      {/* Camera: lets the animated journey zoom into the station */}
      <g data-camera>
        {/* Orbit trajectory */}
        <ellipse
          data-orbit-ring
          cx="1000"
          cy="470"
          rx="460"
          ry="300"
          fill="none"
          stroke="white"
          strokeOpacity="0.2"
          strokeDasharray="4 10"
          opacity={pose && !pose.orbitRing ? 0 : undefined}
        />

        {/* Earth */}
        <g data-earth transform={pose && `translate(${pose.earth[0]} ${pose.earth[1]}) scale(${pose.earth[2]})`}>
          <circle r="300" fill={`url(#${ref('atmo')})`} />
          <circle r="260" fill={`url(#${ref('earth')})`} />
          <g clipPath={`url(#${ref('clip')})`} fill="#34d399" opacity="0.5">
            <path d="M-120,-80 q40,-60 100,-20 q30,40 -20,70 q-60,20 -80,-50z" />
            <path d="M40,40 q60,-30 110,10 q20,60 -40,80 q-70,0 -70,-90z" />
            <path d="M-60,140 q50,-20 80,20 q-20,40 -80,-20z" />
            <path d="M120,-160 q50,-10 70,30 q-30,30 -70,-30z" />
          </g>
        </g>

        {/* Space station */}
        {(!pose || pose.station) && (
          <g data-station transform={pose?.station && `translate(${pose.station[0]} ${pose.station[1]})`}>
            <circle data-station-ring r="58" fill="none" stroke="#a5b4fc" strokeOpacity="0.6" strokeWidth="3" strokeDasharray="14 8" />
            <rect x="-160" y="-12" width="110" height="24" rx="2" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="1.5" />
            <rect x="50" y="-12" width="110" height="24" rx="2" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="1.5" />
            <path d="M-123,-12v24M-87,-12v24M87,-12v24M123,-12v24" stroke="#93c5fd" strokeOpacity="0.6" />
            <rect x="-50" y="-3" width="100" height="6" fill="#cbd5e1" />
            <rect x="-30" y="-22" width="60" height="44" rx="10" fill="#e2e8f0" />
            <circle cx="0" cy="0" r="6" fill="#6366f1" />
            <rect x="-8" y="22" width="16" height="12" fill="#94a3b8" />
          </g>
        )}

        {/* Spacecraft: outer group = position, inner group = heading (drawn pointing up) */}
        <g data-craft transform={pose && `translate(${pose.craft[0]} ${pose.craft[1]})`}>
          <g data-craft-body transform={pose && `rotate(${pose.craft[2]})`}>
            <circle data-heat cy="-30" r="44" fill={`url(#${ref('heat')})`} opacity={pose ? 0 : undefined} />
            {(!pose || pose.chute) && (
              <g data-chute>
                <path d="M-36,-50 L-10,-24 M36,-50 L10,-24 M0,-60 L0,-34" stroke="#e2e8f0" strokeWidth="1" />
                <path d="M-46,-50 Q0,-120 46,-50 Q23,-60 0,-50 Q-23,-60 -46,-50Z" fill="#f97316" />
              </g>
            )}
            <g data-flame transform={`translate(0 26)${pose ? ` scale(1 ${pose.flame ?? 0})` : ''}`}>
              <path d="M-9,0 Q0,46 9,0Z" fill="#fb923c" />
              <path d="M-5,0 Q0,26 5,0Z" fill="#fde68a" />
            </g>
            <path d="M-12,10 L-22,30 L-12,26Z M12,10 L22,30 L12,26Z" fill="#818cf8" />
            <path d="M0,-34 C10,-22 12,-6 12,14 L12,26 L-12,26 L-12,14 C-12,-6 -10,-22 0,-34Z" fill="#f8fafc" />
            <circle cy="-6" r="5" fill="#6366f1" />
          </g>
        </g>
      </g>
    </svg>
  )
}

export function Stars(props: Omit<ComponentProps<'svg'>, 'children'>) {
  return (
    <svg viewBox="0 0 1600 1300" preserveAspectRatio="xMidYMid slice" aria-hidden {...props}>
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="white" opacity={s.o} />
      ))}
    </svg>
  )
}
