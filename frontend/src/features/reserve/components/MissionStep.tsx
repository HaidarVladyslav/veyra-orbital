import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { reserveApi, reserveKeys } from '../api/reserve'
import type { Mission } from '../api/types'
import { errorMessage } from '../model/serverErrors'
import { formatDate, formatMoney, pluralize } from '../model/format'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { ChoiceCard } from '../ui/ChoiceCard'
import { Skeleton } from '../ui/Spinner'
import { StepActions, StepHeader } from '../ui/StepLayout'

interface MissionStepProps {
  selected: Mission | null
  onContinue: (mission: Mission) => void
}

export function MissionStep({ selected, onContinue }: MissionStepProps) {
  const missions = useQuery({
    queryKey: reserveKeys.missions,
    queryFn: ({ signal }) => reserveApi.listMissions(signal),
  })
  const [choice, setChoice] = useState<string | null>(selected?.id ?? null)
  const chosen = missions.data?.find((m) => m.id === choice && m.cabinsAvailable > 0)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (chosen) onContinue(chosen)
  }

  return (
    <form onSubmit={submit} noValidate>
      <StepHeader
        title="Choose your departure"
        description="Every stay is seven nights aboard Veyra Station. First flights leave in March 2031."
      />

      {missions.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading departures">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : missions.isError ? (
        <Alert
          title="We couldn't load the departure schedule"
          action={
            <Button variant="secondary" onClick={() => missions.refetch()} loading={missions.isFetching}>
              Try again
            </Button>
          }
        >
          {errorMessage(missions.error)}
        </Alert>
      ) : missions.data.length === 0 ? (
        <Alert tone="info" title="No departures are open for reservation right now">
          New departures are released throughout the year. Please check back soon.
        </Alert>
      ) : (
        <fieldset>
          <legend className="sr-only">Departure</legend>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {missions.data.map((mission) => {
              const soldOut = mission.cabinsAvailable === 0
              return (
                <ChoiceCard
                  key={mission.id}
                  name="mission"
                  value={mission.id}
                  checked={choice === mission.id}
                  disabled={soldOut}
                  onChange={setChoice}
                >
                  <span className="font-mono text-xs tracking-widest text-indigo-300 uppercase">{mission.name}</span>
                  <span className="mt-3 font-display text-xl font-semibold">{formatDate(mission.launchDate)}</span>
                  <span className="text-sm text-neutral-400">
                    {pluralize(mission.durationDays, 'night')} · returns {formatDate(mission.returnDate)}
                  </span>
                  <span className="mt-auto flex items-end justify-between pt-6 text-sm">
                    <span>
                      {mission.fromPricePerGuestCents !== null && (
                        <>
                          <span className="text-neutral-400">from </span>
                          <span className="font-medium">{formatMoney(mission.fromPricePerGuestCents)}</span>
                          <span className="text-neutral-400"> per guest</span>
                        </>
                      )}
                    </span>
                    <span className="text-neutral-400">{soldOut ? 'Fully booked' : 'Available'}</span>
                  </span>
                </ChoiceCard>
              )
            })}
          </div>
        </fieldset>
      )}

      <StepActions>
        <span />
        <Button type="submit" disabled={!chosen}>
          Continue
        </Button>
      </StepActions>
    </form>
  )
}
