import { useMutation } from '@tanstack/react-query'
import { reserveApi } from '../api/reserve'
import type { Booking, BookingQuote, BookingRequest } from '../api/types'
import { errorMessage, stepToRevisit } from '../model/serverErrors'
import type { StepId } from '../model/steps'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { StepActions, StepHeader } from '../ui/StepLayout'
import { BookingSummary } from './BookingSummary'

interface ConfirmStepProps {
  quote: BookingQuote
  request: BookingRequest
  onEdit: (step: StepId) => void
  onBooked: (booking: Booking) => void
  onRevisit: (step: StepId, notice: string) => void
}

export function ConfirmStep({ quote, request, onEdit, onBooked, onRevisit }: ConfirmStepProps) {
  const booking = useMutation({
    mutationFn: reserveApi.createBooking,
    onSuccess: onBooked,
    onError: (error) => {
      const revisit = stepToRevisit(error)
      if (revisit) onRevisit(revisit.step, revisit.notice)
    },
  })

  const showError = booking.isError && !stepToRevisit(booking.error)

  return (
    <div>
      <StepHeader title="Review and confirm" description="Please check the details below. Our concierge will contact you within one day to arrange training and medicals." />

      {showError && (
        <div className="mb-8">
          <Alert title="Your reservation wasn't completed">{errorMessage(booking.error)}</Alert>
        </div>
      )}

      <BookingSummary quote={quote} onEdit={booking.isPending ? undefined : onEdit} />

      <StepActions>
        <Button variant="ghost" onClick={() => onEdit('guests')} disabled={booking.isPending}>
          Back
        </Button>
        <Button onClick={() => booking.mutate(request)} loading={booking.isPending}>
          {booking.isPending ? 'Reserving…' : showError ? 'Try again' : 'Confirm reservation'}
        </Button>
      </StepActions>
    </div>
  )
}
