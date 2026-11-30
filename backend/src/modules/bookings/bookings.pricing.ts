import { CURRENCY, TAX_RATE_BPS } from './bookings.policy.js';

export interface PriceBreakdown {
  currency: string;
  pricePerGuestCents: number;
  guestCount: number;
  subtotalCents: number;
  taxRateBps: number;
  taxesCents: number;
  totalCents: number;
}

/** Pure price calculation. All amounts are integer cents; taxes are rounded half-up. */
export function calculatePrice(
  pricePerGuestCents: number,
  guestCount: number,
  taxRateBps: number = TAX_RATE_BPS,
): PriceBreakdown {
  if (!Number.isInteger(pricePerGuestCents) || pricePerGuestCents < 0) {
    throw new RangeError('pricePerGuestCents must be a non-negative integer');
  }
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    throw new RangeError('guestCount must be a positive integer');
  }
  if (!Number.isInteger(taxRateBps) || taxRateBps < 0) {
    throw new RangeError('taxRateBps must be a non-negative integer');
  }

  const subtotalCents = pricePerGuestCents * guestCount;
  const taxesCents = Math.round((subtotalCents * taxRateBps) / 10_000);

  return {
    currency: CURRENCY,
    pricePerGuestCents,
    guestCount,
    subtotalCents,
    taxRateBps,
    taxesCents,
    totalCents: subtotalCents + taxesCents,
  };
}
