// Shapes returned by the backend booking API (see backend/README.md).

export interface Mission {
  id: string
  name: string
  destination: string
  description: string
  /** ISO date `YYYY-MM-DD`. */
  launchDate: string
  returnDate: string
  durationDays: number
  status: 'scheduled' | 'cancelled' | 'completed'
  bookable: boolean
  cabinsAvailable: number
  fromPricePerGuestCents: number | null
}

export interface Cabin {
  id: string
  name: string
  description: string
  maxGuests: number
  amenities: string[]
  pricePerGuestCents: number
  remaining: number
  available: boolean
}

export interface Guest {
  firstName: string
  lastName: string
  dateOfBirth: string
  nationality: string
}

export interface Contact {
  email: string
  phone: string
}

export interface GuestDetails {
  contact: Contact
  guests: Guest[]
  specialRequests: string
}

export interface BookingRequest extends GuestDetails {
  missionId: string
  cabinId: string
}

export interface PriceBreakdown {
  currency: string
  pricePerGuestCents: number
  guestCount: number
  subtotalCents: number
  taxRateBps: number
  taxesCents: number
  totalCents: number
}

export interface BookingQuote {
  mission: Pick<Mission, 'id' | 'name' | 'destination' | 'launchDate' | 'returnDate'>
  cabin: Pick<Cabin, 'id' | 'name'>
  contact: Contact
  guests: Guest[]
  specialRequests: string | null
  price: PriceBreakdown
}

export interface Booking extends BookingQuote {
  id: string
  reference: string
  status: 'confirmed' | 'cancelled'
  createdAt: string
}

export interface FieldIssue {
  path: (string | number)[]
  message: string
}
