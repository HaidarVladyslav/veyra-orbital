import { describe, expect, it } from 'vitest';
import { generateReference, REFERENCE_PATTERN } from './reference.js';

describe('generateReference', () => {
  it('produces NX- followed by 6 unambiguous characters', () => {
    for (let i = 0; i < 200; i += 1) {
      const ref = generateReference();
      expect(ref).toMatch(REFERENCE_PATTERN);
      expect(ref).not.toMatch(/[01ILO]/);
    }
  });

  it('is random', () => {
    const refs = new Set(Array.from({ length: 500 }, generateReference));
    expect(refs.size).toBe(500);
  });
});
