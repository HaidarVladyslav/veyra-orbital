import { describe, expect, it } from 'vitest';
import { CURRENCY, TAX_RATE_BPS } from './bookings.policy.js';
import { calculatePrice } from './bookings.pricing.js';

describe('calculatePrice', () => {
  it('multiplies the per-guest price and adds tax', () => {
    expect(calculatePrice(150_000_00, 2, 800)).toEqual({
      currency: CURRENCY,
      pricePerGuestCents: 150_000_00,
      guestCount: 2,
      subtotalCents: 300_000_00,
      taxRateBps: 800,
      taxesCents: 24_000_00,
      totalCents: 324_000_00,
    });
  });

  it('uses the default tax rate', () => {
    expect(calculatePrice(10_000, 1).taxRateBps).toBe(TAX_RATE_BPS);
  });

  it('rounds taxes half-up to whole cents', () => {
    expect(calculatePrice(1, 1, 5_000).taxesCents).toBe(1); // 0.5 → 1
    expect(calculatePrice(1, 1, 4_999).taxesCents).toBe(0);
    expect(calculatePrice(333, 1, 1_000).taxesCents).toBe(33);
  });

  it('keeps total = subtotal + taxes', () => {
    for (const [price, guests] of [[99_999, 3], [1, 8], [123_456_78, 4]]) {
      const p = calculatePrice(price, guests);
      expect(p.totalCents).toBe(p.subtotalCents + p.taxesCents);
    }
  });

  it('supports zero tax', () => {
    expect(calculatePrice(500, 2, 0)).toMatchObject({ taxesCents: 0, totalCents: 1000 });
  });

  it.each([
    [-1, 1, 800],
    [1.5, 1, 800],
    [100, 0, 800],
    [100, 1.5, 800],
    [100, 1, -1],
  ])('rejects invalid input (%d, %d, %d)', (price, guests, rate) => {
    expect(() => calculatePrice(price, guests, rate)).toThrow(RangeError);
  });
});
