import type { PriceBreakdown } from './bookings.pricing.js';
import type { ContactInput, GuestInput } from './bookings.schemas.js';

export type BookingStatus = 'confirmed' | 'cancelled';

export type Guest = GuestInput;
export type Contact = ContactInput;

/** Everything the confirmation step shows before the user submits. */
export interface BookingQuote {
  mission: {
    id: string;
    name: string;
    destination: string;
    launchDate: string;
    returnDate: string;
  };
  cabin: {
    id: string;
    name: string;
  };
  contact: Contact;
  guests: Guest[];
  specialRequests: string | null;
  price: PriceBreakdown;
}

export interface Booking extends BookingQuote {
  id: string;
  reference: string;
  status: BookingStatus;
  /** ISO timestamp. */
  createdAt: string;
}
