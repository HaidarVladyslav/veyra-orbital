import type { Booking } from '../api/types'
import { Button } from '../ui/Button'
import { BookingSummary } from './BookingSummary'

export function SuccessView({ booking, onReset }: { booking: Booking; onReset: () => void }) {
  return (
    <div>
      <header className="mb-10 rounded-2xl border border-indigo-400/40 bg-indigo-400/10 p-6 sm:p-8">
        <p className="font-mono text-xs tracking-[0.3em] text-indigo-300 uppercase">Reservation confirmed</p>
        <h3 data-step-heading tabIndex={-1} className="mt-3 font-display text-3xl font-semibold focus:outline-none">
          Your week aboard Veyra Station is reserved.
        </h3>
        <p className="mt-4 text-neutral-300">
          Your booking reference is{' '}
          <strong className="font-mono text-xl tracking-wider text-white">{booking.reference}</strong>
        </p>
        <p className="mt-1 text-sm text-neutral-400">
          Our concierge will be in touch within one day to plan your training, medicals and arrival. Keep this reference for any questions.
        </p>
      </header>

      <BookingSummary quote={booking} />

      <div className="mt-10 border-t border-neutral-800 pt-6">
        <Button variant="secondary" onClick={onReset}>
          Make another reservation
        </Button>
      </div>
    </div>
  )
}
