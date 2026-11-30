const dateFormat = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const shortDateFormat = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' })

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

/** `2027-03-01` → `Mar 1, 2027` (calendar dates are UTC, so no timezone shift). */
export const formatDate = (iso: string) => dateFormat.format(toDate(iso))

/** `Mar 1 – Mar 4, 2027`. */
export const formatDateRange = (from: string, to: string) =>
  `${shortDateFormat.format(toDate(from))} – ${formatDate(to)}`

/** Integer cents → `$1,250,000` (cents shown only when non-zero). */
export function formatMoney(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)
}

export const pluralize = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`
