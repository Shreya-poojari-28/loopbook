import { z } from 'zod';

import { ADMIN_ACTIONS } from '../models/AdminAction.js';

import { objectId } from './common.validators.js';

const emptyToUndefined = (value) => (value === '' ? undefined : value);
const optional = (schema) => z.preprocess(emptyToUndefined, schema.optional());
const page = z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1000).default(1));
const limit = z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(100).default(25));

export const statsQuery = z.object({
  weeks: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .int('Use whole weeks')
      .min(1, 'At least 1 week')
      .max(52, 'At most 52 weeks')
      .default(12),
  ),
});

export const usersQuery = z.object({
  q: optional(z.string().trim().max(100)),
  role: optional(
    z.enum(['customer', 'crocheter', 'admin'], { error: 'Use customer, crocheter or admin' }),
  ),
  page,
  limit,
});

/** Status chips on the admin designs table. "review" = originals waiting for a decision. */
export const ADMIN_DESIGN_STATUSES = Object.freeze(['draft', 'published', 'hidden', 'review']);

export const adminDesignsQuery = z.object({
  q: optional(z.string().trim().max(100, 'Search is too long')),
  status: optional(
    z.enum(ADMIN_DESIGN_STATUSES, { error: `Use ${ADMIN_DESIGN_STATUSES.join(', ')}` }),
  ),
  source: optional(z.enum(['library', 'original'], { error: 'Use library or original' })),
  page,
  limit,
});

export const roleSchema = z.object({
  role: z.enum(['customer', 'crocheter'], { error: 'Choose customer or crocheter' }),
});

export const hideSchema = z
  .object({
    hidden: z.boolean({ error: 'Send hidden: true or false' }),
    reason: z
      .string()
      .trim()
      .max(500, 'Reason can be at most 500 characters')
      .optional()
      .transform((value) => value || undefined),
  })
  .refine((b) => !b.hidden || (b.reason && b.reason.length >= 10), {
    message: 'Say why (at least 10 characters). The owner will see it.',
    path: ['reason'],
  });

export const actionsQuery = z.object({
  action: optional(z.enum(ADMIN_ACTIONS, { error: 'Unknown action' })),
  target: optional(objectId),
  page,
  limit,
});
