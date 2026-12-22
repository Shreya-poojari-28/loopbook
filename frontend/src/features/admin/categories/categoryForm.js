import { z } from 'zod';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Same rules as the API (category.validators.js). Order is typed as text. */
export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50, 'Use at most 50 characters'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(60, 'Use at most 60 characters')
    .refine((s) => !s || SLUG.test(s), 'Use lowercase letters, numbers and single hyphens'),
  order: z
    .string()
    .trim()
    .refine((s) => !s || /^\d+$/.test(s), 'Use a whole number')
    .refine((s) => !s || Number(s) <= 10000, 'Use at most 10000'),
});

export const emptyCategory = { name: '', slug: '', order: '' };

export const toCategoryValues = (c) => ({
  name: c.name,
  slug: c.slug,
  order: String(c.order ?? 0),
});

/** Body for POST: blank slug / order left out so the API fills them in. */
export function toCreateBody(v) {
  return {
    name: v.name,
    ...(v.slug ? { slug: v.slug } : {}),
    ...(v.order ? { order: Number(v.order) } : {}),
  };
}

/** Body for PATCH: only what changed; null when nothing did. */
export function toUpdateBody(v, category) {
  const body = {};
  if (v.name !== category.name) body.name = v.name;
  if (v.slug && v.slug !== category.slug) body.slug = v.slug;
  const order = v.order ? Number(v.order) : 0;
  if (order !== (category.order ?? 0)) body.order = order;
  return Object.keys(body).length ? body : null;
}
