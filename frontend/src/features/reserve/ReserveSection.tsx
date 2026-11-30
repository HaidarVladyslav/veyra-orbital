import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useReducer, useRef } from 'react'
import { ScrollTrigger } from '../../lib/gsap'
import { scrollToElement } from '../../lib/scroll'
import { reserveKeys } from './api/reserve'
import { CabinStep } from './components/CabinStep'
import { ConfirmStep } from './components/ConfirmStep'
import { GuestStep } from './components/GuestStep'
import { MissionStep } from './components/MissionStep'
import { Stepper } from './components/Stepper'
import { SuccessView } from './components/SuccessView'
import {
  buildBookingRequest,
  canGoTo,
  guestFormDefaults,
  initialReserveState,
  reserveReducer,
} from './model/reserveReducer'
import type { StepId } from './model/steps'
import { Alert } from './ui/Alert'

export const RESERVE_SECTION_ID = 'reserve'

/** "Reserve a seat" (reserve your week) — multi-step flow: mission date → cabin → guest details → confirmation. */
export function ReserveSection() {
  const [state, dispatch] = useReducer(reserveReducer, initialReserveState)
  const queryClient = useQueryClient()
  const root = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  // On step change: bring the section into view and move focus to the new step's heading.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const el = root.current
    if (!el) return
    scrollToElement(el)
    el.querySelector<HTMLElement>('[data-step-heading]')?.focus({ preventScroll: true })
  }, [state.step])

  // Step content changes height; keep ScrollTrigger positions of later sections in sync.
  useEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === 'undefined') return
    let timer: ReturnType<typeof setTimeout>
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(() => ScrollTrigger.refresh(), 150)
    })
    observer.observe(el)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [])

  const goTo = (step: StepId) => dispatch({ type: 'goTo', step })

  // An earlier choice became invalid (sold out, mission closed): refresh availability and go back.
  const revisit = (step: StepId, notice: string) => {
    queryClient.invalidateQueries({ queryKey: reserveKeys.missions })
    dispatch({ type: 'sendBack', step, notice })
  }

  const request = buildBookingRequest(state)

  return (
    <section
      id={RESERVE_SECTION_ID}
      ref={root}
      aria-labelledby="reserve-title"
      className="mx-auto max-w-5xl scroll-mt-6 px-5 py-24 sm:px-8 md:py-32"
    >
      <p className="font-mono text-xs tracking-[0.4em] text-indigo-300 uppercase">Reservations · 2031</p>
      <h2 id="reserve-title" className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
        Reserve your week in orbit.
      </h2>

      {state.step !== 'done' && (
        <div className="mt-10">
          <Stepper current={state.step} canGoTo={(step) => canGoTo(state, step)} onSelect={goTo} />
        </div>
      )}

      {state.notice && (
        <div className="mt-8">
          <Alert tone="info">{state.notice}</Alert>
        </div>
      )}

      <div className="mt-10">
        {state.step === 'mission' && (
          <MissionStep selected={state.mission} onContinue={(mission) => dispatch({ type: 'selectMission', mission })} />
        )}

        {state.step === 'cabin' && state.mission && (
          <CabinStep
            mission={state.mission}
            guestCount={state.guestCount}
            selected={state.cabin}
            onGuestCountChange={(count) => dispatch({ type: 'setGuestCount', count })}
            onContinue={(cabin) => dispatch({ type: 'selectCabin', cabin })}
            onBack={() => goTo('mission')}
          />
        )}

        {state.step === 'guests' && state.mission && state.cabin && (
          <GuestStep
            mission={state.mission}
            cabin={state.cabin}
            defaultValues={guestFormDefaults(state)}
            onBack={(draft) => {
              dispatch({ type: 'saveDetails', details: draft })
              goTo('cabin')
            }}
            onQuoted={(details, quote) => dispatch({ type: 'detailsConfirmed', details, quote })}
            onRevisit={revisit}
          />
        )}

        {state.step === 'confirm' && state.quote && request && (
          <ConfirmStep
            quote={state.quote}
            request={request}
            onEdit={goTo}
            onBooked={(booking) => {
              queryClient.invalidateQueries({ queryKey: reserveKeys.missions })
              dispatch({ type: 'booked', booking })
            }}
            onRevisit={revisit}
          />
        )}

        {state.step === 'done' && state.booking && (
          <SuccessView booking={state.booking} onReset={() => dispatch({ type: 'reset' })} />
        )}
      </div>
    </section>
  )
}
