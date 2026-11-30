import { randomInt } from 'node:crypto';

/** Unambiguous alphabet: no 0/O, 1/I/L. */
export const REFERENCE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const REFERENCE_PREFIX = 'NX';
export const REFERENCE_LENGTH = 6;

export type ReferenceGenerator = () => string;

/** Human-friendly booking reference, e.g. `NX-7KQ4ZP`. */
export const generateReference: ReferenceGenerator = () => {
  let code = '';
  for (let i = 0; i < REFERENCE_LENGTH; i += 1) {
    code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  }
  return `${REFERENCE_PREFIX}-${code}`;
};

export const REFERENCE_PATTERN = new RegExp(
  `^${REFERENCE_PREFIX}-[${REFERENCE_ALPHABET}]{${REFERENCE_LENGTH}}$`,
);
