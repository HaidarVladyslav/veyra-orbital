import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ValidationError } from './errors.js';
import { parse } from './validation.js';

const schema = z.object({ items: z.array(z.object({ n: z.number() })) });

describe('parse', () => {
  it('returns parsed data on success', () => {
    expect(parse(schema, { items: [{ n: 1 }] })).toEqual({ items: [{ n: 1 }] });
  });

  it('throws a ValidationError with field paths on failure', () => {
    try {
      parse(schema, { items: [{ n: 'x' }] });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      const e = error as ValidationError;
      expect(e.status).toBe(400);
      expect(e.code).toBe('VALIDATION_ERROR');
      expect(e.details).toEqual([{ path: ['items', 0, 'n'], message: expect.any(String) }]);
    }
  });
});
