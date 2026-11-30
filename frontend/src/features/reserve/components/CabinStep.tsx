import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { reserveApi, reserveKeys } from '../api/reserve'
import type { Cabin, Mission } from '../api/types'
import { formatDate, formatMoney, pluralize } from '../model/format'
import { errorMessage } from '../model/serverErrors'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { ChoiceCard } from '../ui/ChoiceCard'
import { Skeleton } from '../ui/Spinner'
import { StepActions, StepHeader } from '../ui/StepLayout'

/** Largest party any cabin can host; refined from the API response once loaded. */
const DEFAULT_MAX_PARTY = 4

interface CabinStepProps {
  mission: Mission
  guestCount: number
  selected: Cabin | null
  onGuestCountChange: (count: number) => void
  onContinue: (cabin: Cabin) => void
  onBack: () => void
}

function unavailableReason(cabin: Cabin, guestCount: number): string | null {
  if (cabin.remaining === 0) return 'Sold out'
  if (guestCount > cabin.maxGuests) return `Fits up to ${pluralize(cabin.maxGuests, 'guest')}`
  if (!cabin.available) return 'Unavailable'
  return null
}

export function CabinStep({ mission, guestCount, selected, onGuestCountChange, onContinue, onBack }: CabinStepProps) {
  const cabins = useQuery({
    queryKey: reserveKeys.cabins(mission.id, guestCount),
    queryFn: ({ signal }) => reserveApi.listCabins(mission.id, guestCount, signal),
    placeholderData: keepPreviousData, // keep cards on screen while the party size changes
  })
  const [choice, setChoice] = useState<string | null>(selected?.id ?? null)
  const chosen = cabins.data?.find((c) => c.id === choice && c.available && guestCount <= c.maxGuests)
  const maxParty = cabins.data?.length ? Math.max(...cabins.data.map((c) => c.maxGuests)) : DEFAULT_MAX_PARTY

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (chosen && !cabins.isPlaceholderData) onContinue(chosen)
  }

  return (
    <form onSubmit={submit} noValidate>
      <StepHeader
        title="Pick your cabin"
        description={`${mission.name} · launches ${formatDate(mission.launchDate)}`}
      />

      <div className="mb-8 flex items-center justify-between gap-4 rounded-2xl border border-neutral-800 bg-neutral-900 px-5 py-4">
        <div>
          <p className="font-medium" id="party-size-label">
            Travellers
          </p>
          <p className="text-sm text-neutral-400">Everyone must be 18 or older on launch day.</p>
        </div>
        <div className="flex items-center gap-3" role="group" aria-labelledby="party-size-label">
          <Button
            variant="secondary"
            className="size-10 px-0! py-0!"
            aria-label="Remove a traveller"
            disabled={guestCount <= 1}
            onClick={() => onGuestCountChange(guestCount - 1)}
          >
            −
          </Button>
          <output aria-live="polite" className="w-6 text-center text-lg font-semibold">
            {guestCount}
          </output>
          <Button
            variant="secondary"
            className="size-10 px-0! py-0!"
            aria-label="Add a traveller"
            disabled={guestCount >= maxParty}
            onClick={() => onGuestCountChange(guestCount + 1)}
          >
            +
          </Button>
        </div>
      </div>

      {cabins.isPending ? (
        <div className="grid gap-4 md:grid-cols-3" aria-busy="true" aria-label="Loading cabins">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : cabins.isError ? (
        <Alert
          title="We couldn't load the cabins"
          action={
            <Button variant="secondary" onClick={() => cabins.refetch()} loading={cabins.isFetching}>
              Try again
            </Button>
          }
        >
          {errorMessage(cabins.error)}
        </Alert>
      ) : (
        <fieldset aria-busy={cabins.isPlaceholderData || undefined}>
          <legend className="sr-only">Cabin</legend>
          <div className={`grid gap-4 md:grid-cols-3 ${cabins.isPlaceholderData ? 'opacity-60' : ''}`}>
            {cabins.data.map((cabin) => {
              const reason = unavailableReason(cabin, guestCount)
              return (
                <ChoiceCard
                  key={cabin.id}
                  name="cabin"
                  value={cabin.id}
                  checked={choice === cabin.id && !reason}
                  disabled={!!reason}
                  onChange={setChoice}
                >
                  <span className="font-display text-xl font-semibold">{cabin.name}</span>
                  <span className="mt-1 text-sm text-neutral-400">{cabin.description}</span>
                  <ul className="mt-4 space-y-1 text-sm text-neutral-300">
                    {cabin.amenities.map((a) => (
                      <li key={a}>· {a}</li>
                    ))}
                  </ul>
                  <span className="mt-auto pt-6">
                    <span className="block text-lg font-semibold">
                      {formatMoney(cabin.pricePerGuestCents * guestCount)}
                    </span>
                    <span className="block text-sm text-neutral-500">
                      {formatMoney(cabin.pricePerGuestCents)} per guest · up to {cabin.maxGuests}
                    </span>
                    <span className={`mt-2 block text-sm ${reason ? 'text-red-300' : 'text-neutral-400'}`}>
                      {reason ?? (cabin.remaining <= 2 ? `Only ${cabin.remaining} left` : `${cabin.remaining} available`)}
                    </span>
                  </span>
                </ChoiceCard>
              )
            })}
          </div>
        </fieldset>
      )}

      <StepActions>
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button type="submit" disabled={!chosen || cabins.isPlaceholderData}>
          Continue
        </Button>
      </StepActions>
    </form>
  )
}
