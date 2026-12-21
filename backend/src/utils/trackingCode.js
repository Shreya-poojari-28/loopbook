import { randomInt } from 'node:crypto';

// No 0/o, 1/l/i, so codes read aloud or copied by hand don't get mixed up.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const RANDOM_LENGTH = 8; // 31^8 ≈ 850 billion

export const TRACKING_PATTERN = new RegExp(`^rq-\\d+-[${ALPHABET}]{${RANDOM_LENGTH}}$`);

/**
 * "RQ-1042-x7k2m9qa": the request number to quote in chats, then a random part
 * that makes the tracking link impossible to guess. Stored lower-case, so matching
 * is case-insensitive.
 */
export function makeTrackingCode(number) {
  let random = '';
  for (let i = 0; i < RANDOM_LENGTH; i += 1) random += ALPHABET[randomInt(ALPHABET.length)];
  return `rq-${number}-${random}`;
}

/** How the code is shown to people: "RQ-1042-x7k2m9qa". */
export const displayCode = (code) => code.replace(/^rq-/, 'RQ-');
