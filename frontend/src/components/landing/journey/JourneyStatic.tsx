import { chapters, eyebrow } from './data'
import { InteriorArt } from './Interior'
import { Scene, Stars, type Pose } from './Scene'

type Frame = { pose: Pose; viewBox: string; sky?: boolean }

// One still exterior frame per non-interior chapter (keyed by chapter index).
const frames: Record<number, Frame> = {
  0: { pose: { earth: [1000, 1250, 2.4], craft: [1000, 430, 0], flame: 1 }, viewBox: '560 200 880 550', sky: true },
  1: { pose: { earth: [1000, 470, 1], craft: [1460, 470, 180], flame: 0.35, orbitRing: true }, viewBox: '460 110 1080 675' },
  2: { pose: { earth: [820, 470, 0.85], craft: [1380, 268, 0], station: [1380, 200] }, viewBox: '560 120 1040 650' },
  6: { pose: { earth: [1000, 1250, 2.4], craft: [1000, 595, 0], chute: true }, viewBox: '560 250 880 550', sky: true },
}

// Reduced-motion version of the journey: same story, no pinning, no animation.
export function JourneyStatic() {
  return (
    <section id="journey" aria-label="The journey" className="mx-auto max-w-6xl space-y-20 px-5 py-24 sm:px-8 lg:space-y-28">
      {chapters.map((c, i) => {
        const frame = frames[i]
        return (
          <article key={c.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={i % 2 ? 'lg:order-2' : undefined}>
              <p className="font-mono text-xs tracking-[0.3em] text-indigo-300 uppercase">{eyebrow(c)}</p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">{c.title}</h2>
              <p className="mt-3 max-w-md text-neutral-400 sm:text-lg">{c.body}</p>
            </div>

            {c.interior === 'experiences' ? (
              <InteriorArt kind="experiences" />
            ) : (
              <div className="relative aspect-16/10 overflow-hidden rounded-3xl border border-white/10 bg-neutral-950">
                <Stars className="absolute inset-0 size-full" />
                {c.interior ? (
                  <InteriorArt kind={c.interior} className="absolute inset-0 size-full p-4" />
                ) : (
                  <>
                    {frame.sky && (
                      <div className="absolute inset-0 bg-linear-to-t from-sky-600/50 via-indigo-950/40 to-transparent" />
                    )}
                    <Scene
                      className="absolute inset-0 size-full"
                      viewBox={frame.viewBox}
                      preserveAspectRatio="xMidYMid slice"
                      pose={frame.pose}
                    />
                  </>
                )}
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}
