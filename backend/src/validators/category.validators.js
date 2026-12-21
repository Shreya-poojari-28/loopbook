import { z } from 'zod';

import { SLUG_PATTERN } from '../utils/slugify.js';

const name = z
  .string({ error: 'Name is required' })
  .trim()
  .min(1, 'Name is required')
  .max(50, 'Use at most 50 characters');

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(60, 'Use at most 60 characters')
  .regex(SLUG_PATTERN, 'Use lowercase letters, numbers and single hyphens, e.g. home-decor');

const order = z
  .number({ error: 'Must be a number' })
  .int('Must be a whole number')
  .min(0, 'Must be 0 or more')
  .max(10000, 'Must be at most 10000');

// slug is optional: it is made from the name when left out.
export const createCategorySchema = z.object({
  name,
  slug: slug.optional(),
  order: order.optional(),
});

// Renaming keeps the slug (links keep working) unless a new slug is sent too.
export const updateCategorySchema = z
  .object({ name: name.optional(), slug: slug.optional(), order: order.optional() })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'Send at least one of name, slug or order',
  });
