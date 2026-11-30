import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useForm, useWatch, type FieldPath } from 'react-hook-form'
import { ApiError } from '../api/client'
import { reserveApi } from '../api/reserve'
import type { BookingQuote, Cabin, GuestDetails, Mission } from '../api/types'
import { getCountries } from '../model/countries'
import { formatDate } from '../model/format'
import { errorMessage, issuesToFieldErrors, stepToRevisit } from '../model/serverErrors'
import type { StepId } from '../model/steps'
import { createGuestDetailsSchema, SPECIAL_REQUESTS_MAX_LENGTH } from '../model/validation'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { SelectField, TextAreaField, TextField } from '../ui/Field'
import { StepActions, StepHeader } from '../ui/StepLayout'

interface GuestStepProps {
  mission: Mission
  cabin: Cabin
  defaultValues: GuestDetails
  /** Receives the values typed so far, so they survive going back a step. */
  onBack: (draft: GuestDetails) => void
  onQuoted: (details: GuestDetails, quote: BookingQuote) => void
  onRevisit: (step: StepId, notice: string) => void
}

const trimDetails = (values: GuestDetails): GuestDetails => ({
  contact: { email: values.contact.email.trim(), phone: values.contact.phone.trim() },
  guests: values.guests.map((g) => ({ ...g, firstName: g.firstName.trim(), lastName: g.lastName.trim() })),
  specialRequests: values.specialRequests.trim(),
})

export function GuestStep({ mission, cabin, defaultValues, onBack, onQuoted, onRevisit }: GuestStepProps) {
  const schema = useMemo(() => createGuestDetailsSchema(mission.launchDate), [mission.launchDate])
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    getValues,
    control,
    formState: { errors },
  } = useForm<GuestDetails>({ resolver: zodResolver(schema), defaultValues, mode: 'onTouched' })

  const quote = useMutation({ mutationFn: reserveApi.quote })
  const countries = getCountries()
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const requestsLength = useWatch({ control, name: 'specialRequests' })?.length ?? 0

  const onSubmit = handleSubmit(async (values) => {
    const details = trimDetails(values)
    try {
      const result = await quote.mutateAsync({ missionId: mission.id, cabinId: cabin.id, ...details })
      onQuoted(details, result)
    } catch (error) {
      const revisit = stepToRevisit(error)
      if (revisit) return onRevisit(revisit.step, revisit.notice)

      // Field-level problems found by the server (e.g. age on launch day) go next to the field.
      if (error instanceof ApiError && error.details.length > 0) {
        const fieldErrors = Object.entries(issuesToFieldErrors(error.details))
        fieldErrors.forEach(([name, message]) =>
          setError(name as FieldPath<GuestDetails>, { type: 'server', message }),
        )
        if (fieldErrors[0]) setFocus(fieldErrors[0][0] as FieldPath<GuestDetails>)
      }
    }
  })

  // Show a banner only for errors we couldn't attach to a field.
  const bannerError =
    quote.isError && !(quote.error instanceof ApiError && quote.error.details.length > 0) ? quote.error : null

  return (
    <form onSubmit={onSubmit} noValidate>
      <StepHeader
        title="Who's flying?"
        description={`${cabin.name} on ${mission.name}, launching ${formatDate(mission.launchDate)}. Enter names exactly as they appear on each passport.`}
      />

      {bannerError && (
        <div className="mb-8">
          <Alert title="We couldn't check your details">{errorMessage(bannerError)}</Alert>
        </div>
      )}

      <fieldset className="rounded-2xl border border-neutral-800 p-5 sm:p-6">
        <legend className="px-2 font-medium">Contact</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.contact?.email?.message}
            {...register('contact.email')}
          />
          <TextField
            label="Phone"
            type="tel"
            autoComplete="tel"
            placeholder="+1 415 555 0123"
            hint="Include the country code"
            error={errors.contact?.phone?.message}
            {...register('contact.phone')}
          />
        </div>
      </fieldset>

      {defaultValues.guests.map((_, i) => {
        const guestErrors = errors.guests?.[i]
        return (
          <fieldset key={i} className="mt-6 rounded-2xl border border-neutral-800 p-5 sm:p-6">
            <legend className="px-2 font-medium">
              Guest {i + 1}
              {i === 0 && <span className="text-neutral-500"> · lead guest</span>}
            </legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="First name"
                autoComplete={i === 0 ? 'given-name' : 'off'}
                error={guestErrors?.firstName?.message}
                {...register(`guests.${i}.firstName`)}
              />
              <TextField
                label="Last name"
                autoComplete={i === 0 ? 'family-name' : 'off'}
                error={guestErrors?.lastName?.message}
                {...register(`guests.${i}.lastName`)}
              />
              <TextField
                label="Date of birth"
                type="date"
                max={today}
                autoComplete={i === 0 ? 'bday' : 'off'}
                error={guestErrors?.dateOfBirth?.message}
                {...register(`guests.${i}.dateOfBirth`)}
              />
              <SelectField
                label="Nationality"
                error={guestErrors?.nationality?.message}
                {...register(`guests.${i}.nationality`)}
              >
                <option value="">Select…</option>
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </SelectField>
            </div>
          </fieldset>
        )
      })}

      <TextAreaField
        className="mt-6"
        label="Special requests (optional)"
        placeholder="Dietary needs, accessibility, celebrations…"
        maxLength={SPECIAL_REQUESTS_MAX_LENGTH}
        hint={`${requestsLength}/${SPECIAL_REQUESTS_MAX_LENGTH}`}
        error={errors.specialRequests?.message}
        {...register('specialRequests')}
      />

      <StepActions>
        <Button variant="ghost" onClick={() => onBack(getValues())} disabled={quote.isPending}>
          Back
        </Button>
        <Button type="submit" loading={quote.isPending}>
          {quote.isPending ? 'Checking…' : 'Review reservation'}
        </Button>
      </StepActions>
    </form>
  )
}
