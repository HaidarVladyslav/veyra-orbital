/** A cabin type as offered on a specific mission (step 2 of the booking flow). */
export interface CabinOption {
  id: string;
  name: string;
  description: string;
  maxGuests: number;
  amenities: string[];
  pricePerGuestCents: number;
  /** Units of this cabin type still available on the mission. */
  remaining: number;
  /** Whether the cabin can be selected (has units left and fits the requested party size). */
  available: boolean;
}
