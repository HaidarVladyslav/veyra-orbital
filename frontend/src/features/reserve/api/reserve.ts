import { request } from './client'
import type { Booking, BookingQuote, BookingRequest, Cabin, Mission } from './types'

export const reserveApi = {
  /** Step 1 — launch dates open for booking. */
  listMissions: (signal?: AbortSignal) => request<Mission[]>('/api/missions', { signal }),

  /** Step 2 — cabins on a mission, flagged for the party size. */
  listCabins: (missionId: string, guests: number, signal?: AbortSignal) =>
    request<Cabin[]>(`/api/missions/${encodeURIComponent(missionId)}/cabins?guests=${guests}`, { signal }),

  /** Step 3 → 4 — server-side validation + price summary. Saves nothing. */
  quote: (body: BookingRequest) => request<BookingQuote>('/api/bookings/quote', { method: 'POST', body }),

  /** Step 4 — submit the booking. */
  createBooking: (body: BookingRequest) => request<Booking>('/api/bookings', { method: 'POST', body }),
}

export const reserveKeys = {
  missions: ['missions'] as const,
  cabins: (missionId: string, guests: number) => ['missions', missionId, 'cabins', guests] as const,
}
