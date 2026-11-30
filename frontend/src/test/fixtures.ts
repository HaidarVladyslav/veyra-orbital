import type { Booking, BookingQuote, Cabin, GuestDetails, Mission } from '../features/reserve/api/types'

export const mission = (overrides: Partial<Mission> = {}): Mission => ({
  id: 'aurora-01',
  name: 'Aurora I',
  destination: 'Low Earth Orbit',
  description: '3 days to Low Earth Orbit.',
  launchDate: '2027-03-01',
  returnDate: '2027-03-04',
  durationDays: 3,
  status: 'scheduled',
  bookable: true,
  cabinsAvailable: 10,
  fromPricePerGuestCents: 250_000_00,
  ...overrides,
})

export const cabin = (overrides: Partial<Cabin> = {}): Cabin => ({
  id: 'panorama-suite',
  name: 'Panorama Suite',
  description: 'A twin suite with a cupola window.',
  maxGuests: 2,
  amenities: ['Cupola window'],
  pricePerGuestCents: 320_000_00,
  remaining: 3,
  available: true,
  ...overrides,
})

export const CABINS: Cabin[] = [
  cabin({ id: 'orbital-pod', name: 'Orbital Pod', maxGuests: 1, pricePerGuestCents: 250_000_00, remaining: 6 }),
  cabin(),
  cabin({ id: 'commander-suite', name: 'Commander Suite', maxGuests: 4, pricePerGuestCents: 410_000_00, remaining: 1 }),
]

export const guestDetails = (overrides: Partial<GuestDetails> = {}): GuestDetails => ({
  contact: { email: 'ada@example.com', phone: '+44 20 7946 0958' },
  guests: [{ firstName: 'Ada', lastName: 'Lovelace', dateOfBirth: '1990-05-17', nationality: 'GB' }],
  specialRequests: '',
  ...overrides,
})

export const quote = (overrides: Partial<BookingQuote> = {}): BookingQuote => ({
  mission: { id: 'aurora-01', name: 'Aurora I', destination: 'Low Earth Orbit', launchDate: '2027-03-01', returnDate: '2027-03-04' },
  cabin: { id: 'panorama-suite', name: 'Panorama Suite' },
  contact: { email: 'ada@example.com', phone: '+442079460958' },
  guests: guestDetails().guests,
  specialRequests: null,
  price: {
    currency: 'USD',
    pricePerGuestCents: 320_000_00,
    guestCount: 1,
    subtotalCents: 320_000_00,
    taxRateBps: 800,
    taxesCents: 25_600_00,
    totalCents: 345_600_00,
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
