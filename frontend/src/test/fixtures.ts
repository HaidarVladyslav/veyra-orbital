import type { Booking, BookingQuote, Cabin, GuestDetails, Mission } from '../features/reserve/api/types'

export const mission = (overrides: Partial<Mission> = {}): Mission => ({
  id: 'vo-01',
  name: 'Flight VO-01 · Inaugural',
  destination: 'Veyra Station · Low Earth Orbit',
  description: '7 nights aboard Veyra Station.',
  launchDate: '2031-03-14',
  returnDate: '2031-03-21',
  durationDays: 7,
  status: 'scheduled',
  bookable: true,
  cabinsAvailable: 12,
  fromPricePerGuestCents: 395_000_00,
  ...overrides,
})

export const cabin = (overrides: Partial<Cabin> = {}): Cabin => ({
  id: 'panorama-suite',
  name: 'Panorama Suite',
  description: 'A suite for two, built around a floor-to-ceiling window onto the Earth.',
  maxGuests: 2,
  amenities: ['18 m² suite for two'],
  pricePerGuestCents: 450_000_00,
  remaining: 4,
  available: true,
  ...overrides,
})

export const CABINS: Cabin[] = [
  cabin({ id: 'orbit-suite', name: 'Orbit Suite', maxGuests: 1, pricePerGuestCents: 395_000_00, remaining: 6 }),
  cabin(),
  cabin({ id: 'commander-suite', name: 'Commander Suite', maxGuests: 4, pricePerGuestCents: 520_000_00, remaining: 2 }),
]

export const guestDetails = (overrides: Partial<GuestDetails> = {}): GuestDetails => ({
  contact: { email: 'ada@example.com', phone: '+44 20 7946 0958' },
  guests: [{ firstName: 'Ada', lastName: 'Lovelace', dateOfBirth: '1990-05-17', nationality: 'GB' }],
  specialRequests: '',
  ...overrides,
})

export const quote = (overrides: Partial<BookingQuote> = {}): BookingQuote => ({
  mission: {
    id: 'vo-01',
    name: 'Flight VO-01 · Inaugural',
    destination: 'Veyra Station · Low Earth Orbit',
    launchDate: '2031-03-14',
    returnDate: '2031-03-21',
  },
  cabin: { id: 'panorama-suite', name: 'Panorama Suite' },
  contact: { email: 'ada@example.com', phone: '+442079460958' },
  guests: guestDetails().guests,
  specialRequests: null,
  price: {
    currency: 'USD',
    pricePerGuestCents: 450_000_00,
    guestCount: 1,
    subtotalCents: 450_000_00,
    taxRateBps: 800,
    taxesCents: 36_000_00,
    totalCents: 486_000_00,
  },
  ...overrides,
})

export const booking = (overrides: Partial<Booking> = {}): Booking => ({
  ...quote(),
  id: '7d0a2f9e-0000-4000-8000-000000000000',
  reference: 'NX-7KQ4ZP',
  status: 'confirmed',
  createdAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
})
