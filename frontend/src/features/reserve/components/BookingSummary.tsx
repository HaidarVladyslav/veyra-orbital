import type { ReactNode } from 'react'
import type { BookingQuote } from '../api/types'
import { getCountries } from '../model/countries'
import { formatDate, formatDateRange, formatMoney, pluralize } from '../model/format'
import type { StepId } from '../model/steps'

interface BookingSummaryProps {
  quote: BookingQuote
  /** When provided, each section gets an "Edit" link back to its step. */
  onEdit?: (step: StepId) => void
}

function Section({ title, step, onEdit, children }: { title: string; step: StepId; onEdit?: (s: StepId) => void; children: ReactNode }) {
  return (
    <section className="border-b border-neutral-800 py-5 first:pt-0 last:border-0">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-sm tracking-wider text-neutral-500 uppercase">{title}</h4>
        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(step)}
            className="text-sm text-indigo-300 hover:text-indigo-200 focus-visible:outline-2 focus-visible:outline-indigo-400"
          >
            Edit<span className="sr-only"> {title.toLowerCase()}</span>
          </button>
        )}
      </div>
      {children}
    </section>
  )
}

export function BookingSummary({ quote, onEdit }: BookingSummaryProps) {
  const { mission, cabin, guests, contact, price } = quote
  const countryName = (code: string) => getCountries().find((c) => c.code === code)?.name ?? code

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div>
        <Section title="Departure" step="mission" onEdit={onEdit}>
          <p className="font-display text-xl font-semibold">{mission.name}</p>
          <p className="text-neutral-400">
            {mission.destination} · {formatDateRange(mission.launchDate, mission.returnDate)}
          </p>
        </Section>

        <Section title="Suite" step="cabin" onEdit={onEdit}>
          <p className="font-medium">{cabin.name}</p>
          <p className="text-neutral-400">{pluralize(price.guestCount, 'guest')}</p>
        </Section>

        <Section title="Guests" step="guests" onEdit={onEdit}>
          <ul className="space-y-1">
            {guests.map((g, i) => (
              <li key={i}>
                {g.firstName} {g.lastName}
                <span className="text-neutral-500">
                  {' '}
                  · born {formatDate(g.dateOfBirth)} · {countryName(g.nationality)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-neutral-400">
            {contact.email} · {contact.phone}
          </p>
          {quote.specialRequests && <p className="mt-3 text-neutral-400">“{quote.specialRequests}”</p>}
        </Section>
      </div>

      <dl className="h-fit space-y-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-6 text-sm">
        <div className="flex justify-between">
          <dt className="text-neutral-400">
            {formatMoney(price.pricePerGuestCents, price.currency)} × {pluralize(price.guestCount, 'guest')}
          </dt>
          <dd>{formatMoney(price.subtotalCents, price.currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-neutral-400">Launch taxes ({price.taxRateBps / 100}%)</dt>
          <dd>{formatMoney(price.taxesCents, price.currency)}</dd>
        </div>
        <div className="flex justify-between border-t border-neutral-800 pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatMoney(price.totalCents, price.currency)}</dd>
        </div>
      </dl>
    </div>
  )
}
