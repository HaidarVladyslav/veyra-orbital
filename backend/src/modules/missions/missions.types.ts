export type MissionStatus = 'scheduled' | 'cancelled' | 'completed';

export interface Mission {
  id: string;
  name: string;
  destination: string;
  description: string;
  /** ISO date `YYYY-MM-DD`. */
  launchDate: string;
  /** ISO date `YYYY-MM-DD`. */
  returnDate: string;
  durationDays: number;
  status: MissionStatus;
}

/** Mission as shown on step 1 (date selection) of the booking flow. */
export interface MissionSummary extends Mission {
  bookable: boolean;
  /** Cabin units still available across all cabin types. */
  cabinsAvailable: number;
  /** Cheapest per-guest price among cabins that still have availability; null when sold out. */
  fromPricePerGuestCents: number | null;
}

export interface MissionDateRange {
  from: string;
  /** Inclusive upper bound; omit for every future departure. */
  to?: string;
}
