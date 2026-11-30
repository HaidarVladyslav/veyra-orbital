import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { reserveApi, reserveKeys } from '../api/reserve'
import type { Mission } from '../api/types'
import { errorMessage } from '../model/serverErrors'
import { formatDateRange, formatMoney, pluralize } from '../model/format'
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
      <StepHeader title="Choose your launch date" description="Every mission departs from the Veyra spaceport." />

      {missions.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading missions">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : missions.isError ? (
        <Alert
          title="We couldn't load the launch schedule"
          action={
            <Button variant="secondary" onClick={() => missions.refetch()} loading={missions.isFetching}>
              Try again
            </Button>
          }
        >
          {errorMessage(missions.error)}
        </Alert>
      ) : missions.data.length === 0 ? (
        <Alert tone="info" title="No launches are open for booking right now">
          New missions are added regularly — please check back soon.
        </Alert>
      ) : (
        <fieldset>
          <legend className="sr-only">Launch date</legend>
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
                  <span className="font-mono text-xs tracking-widest text-indigo-300 uppercase">
                    {formatDateRange(mission.launchDate, mission.returnDate)}
                  </span>
                  <span className="mt-3 font-display text-xl font-semibold">{mission.name}</span>
                  <span className="text-sm text-neutral-400">
                    {mission.destination} · {pluralize(mission.durationDays, 'day')}
                  </span>
                  <span className="mt-auto flex items-end justify-between pt-6 text-sm">
                    <span>
                      {mission.fromPricePerGuestCents !== null && (
                        <>
                          <span className="text-neutral-500">from </span>
                          <span className="font-medium">{formatMoney(mission.fromPricePerGuestCents)}</span>
                        </>
                      )}
                    </span>
                    <span className={soldOut ? 'text-red-300' : 'text-neutral-400'}>
                      {soldOut ? 'Sold out' : `${pluralize(mission.cabinsAvailable, 'cabin')} left`}
                    </span>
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
