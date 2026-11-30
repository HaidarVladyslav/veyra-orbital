import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import { MODULES, ModulePreview, moduleById, type ModuleId } from './modules'
import type { FocusRequest } from './StationCanvas'

// three.js is only downloaded when the visitor scrolls near this section.
const StationCanvas = lazy(() => import('./StationCanvas'))

export function StationExplorer() {
  const section = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)
  const [hovered, setHovered] = useState<ModuleId | null>(null)
  const [selected, setSelected] = useState<ModuleId | null>(null)
  const [focus, setFocus] = useState<FocusRequest>(null)
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')

  const hotspots = useRef<Partial<Record<ModuleId, HTMLElement | null>>>({})
  const card = useRef<HTMLDivElement>(null)

  const active = hovered ?? selected
  const activeModule = active ? moduleById(active) : null

  // Load when close, render only while on screen.
  useEffect(() => {
    const el = section.current!
    const load = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px 0px' })
    const run = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    load.observe(el)
    run.observe(el)
    return () => {
      load.disconnect()
      run.disconnect()
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelected(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const choose = useCallback((id: ModuleId | null, turn = false) => {
    setSelected(id)
    if (id && turn) setFocus((f) => ({ id, n: (f?.n ?? 0) + 1 }))
  }, [])

  return (
    <section ref={section} id="station" aria-labelledby="explore-title" className="relative px-5 py-24 sm:px-8 lg:py-32">
      <div className="mx-auto max-w-6xl">
        <p className="font-mono text-xs tracking-[0.3em] text-indigo-300 uppercase">Veyra Station</p>
        <h2 id="explore-title" className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-6xl">
          Explore the station.
        </h2>
        <p className="mt-4 max-w-xl text-neutral-400 sm:text-lg">
          Drag to rotate. Hover a module — or tap it — to preview what’s inside.
        </p>
      </div>

      <div className="relative mx-auto mt-10 h-[min(78svh,720px)] min-h-[440px] max-w-7xl overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_120%,rgb(37_99_235/0.25),transparent_60%)] bg-neutral-950">
        {near ? (
          <Suspense fallback={<Loading />}>
            <StationCanvas
              active={active}
              focus={focus}
              running={visible}
              reduceMotion={reduceMotion}
              onHover={setHovered}
              onSelect={(id) => choose(id)}
              hotspots={hotspots}
              card={card}
            />
          </Suspense>
        ) : (
          <Loading />
        )}

        {/* Hotspots (pointer helpers; the module buttons below are the accessible controls) */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {MODULES.map((m) => (
            <span
              key={m.id}
              ref={(el) => {
                hotspots.current[m.id] = el
              }}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(m.id)}
              onPointerLeave={() => setHovered(null)}
              onClick={() => choose(m.id)}
              className="absolute top-0 left-0 -mt-3 -ml-3 grid size-6 cursor-pointer place-items-center opacity-0 transition-opacity"
            >
              <span className="absolute size-6 rounded-full bg-indigo-400/40 motion-safe:animate-ping" />
              <span className={`relative size-2.5 rounded-full ring-2 ring-neutral-950 ${active === m.id ? 'bg-white' : 'bg-indigo-300'}`} />
            </span>
          ))}
        </div>

        {/* Preview card */}
        <div
          ref={card}
          id="station-card"
          role="region"
          aria-live="polite"
          aria-label={activeModule ? activeModule.title : 'Module preview'}
          className={`absolute inset-x-3 bottom-3 overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/90 shadow-2xl backdrop-blur-md transition-opacity duration-200 sm:inset-x-auto sm:bottom-auto sm:w-80 ${
            activeModule ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          {activeModule && (
            <>
              <div className="relative hidden aspect-16/9 border-b border-white/10 bg-neutral-950 sm:block">
                <ModulePreview id={activeModule.id} />
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold sm:text-xl">{activeModule.title}</h3>
                  {selected && (
                    <button
                      type="button"
                      onClick={() => choose(null)}
                      className="-m-1 rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
                      aria-label="Close preview"
                    >
                      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </button>
                  )}
                </div>
                <p className="mt-2 text-sm text-neutral-400">{activeModule.blurb}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {activeModule.stats.map((s) => (
                    <li key={s} className="rounded-full bg-white/5 px-2.5 py-1 font-mono text-[11px] text-indigo-200">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Module buttons: keyboard/screen-reader control and a legend */}
      <ul className="mx-auto mt-6 flex max-w-7xl flex-wrap justify-center gap-2" aria-label="Station modules">
        {MODULES.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              aria-pressed={selected === m.id}
              aria-controls="station-card"
              onClick={() => choose(selected === m.id ? null : m.id, true)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(m.id)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(m.id)}
              onBlur={() => setHovered(null)}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                active === m.id
                  ? 'border-indigo-400 bg-indigo-500/20 text-white'
                  : 'border-white/15 text-neutral-300 hover:border-white/30'
              }`}
            >
              {m.label}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Loading() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <span className="font-mono text-xs tracking-[0.3em] text-neutral-500 uppercase">Loading station…</span>
    </div>
  )
}
