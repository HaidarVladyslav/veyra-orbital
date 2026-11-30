import type { z } from 'zod';
import { ValidationError } from './errors.js';

/** Parses `input` with `schema`, throwing a ValidationError (HTTP 400) with field-level details. */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError(
      result.error.issues.map((issue) => ({
        path: issue.path.map((p) => (typeof p === 'number' ? p : String(p))),
        message: issue.message,
      })),
    );
  }
  return result.data;
}
