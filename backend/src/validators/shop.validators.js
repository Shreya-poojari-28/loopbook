import { z } from 'zod';

import { HANDLE_PATTERN, MAX_OFFERINGS, RESERVED_HANDLES } from '../models/CrocheterProfile.js';

import { objectId, pageQuery } from './common.validators.js';

export const handleField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    HANDLE_PATTERN,
    'Use 3–30 lowercase letters, numbers and single hyphens, e.g. priya-crochets',
  )
  .refine(
    (handle) => !RESERVED_HANDLES.has(handle),
    'This handle is reserved, please pick another',
  );

/** Optional text; "" or null clears it. */
const clearable = (max, label) =>
  z
    .union([z.string().trim().max(max, `${label} can be at most ${max} characters`), z.null()])
    .transform((value) => (value ? value : null));

/** "+91 98765-43210" → "919876543210". A country code is required for wa.me links. */
export const whatsapp = z.union([z.string(), z.null()]).transform((value, ctx) => {
  if (!value?.trim()) return null;
  const plus = value.trim().startsWith('+');
  const digits = value.replace(/[\s\-().+]/g, '');
  if (!/^\d+$/.test(digits) || digits.length < 8 || digits.length > 15) {
    ctx.addIssue({ code: 'custom', message: 'Enter a phone number, e.g. +91 98765 43210' });
    return z.NEVER;
  }
  if (!plus && digits.length <= 10) {
    ctx.addIssue({ code: 'custom', message: 'Add the country code, e.g. +91 98765 43210' });
    return z.NEVER;
  }
  return digits;
});

/** "@priya.crochets", "instagram.com/priya.crochets/" → "priya.crochets" */
export const instagram = z.union([z.string(), z.null()]).transform((value, ctx) => {
  if (!value?.trim()) return null;
  const handle = value
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '')
    .toLowerCase();
  if (!/^[a-z0-9._]{1,30}$/.test(handle)) {
    ctx.addIssue({ code: 'custom', message: 'Enter your Instagram handle, e.g. @priya.crochets' });
    return z.NEVER;
  }
  return handle;
});

const price = z.number().int('Use whole rupees').min(0).max(1_000_000);

const shopFields = {
  handle: handleField,
  displayName: z.string().trim().min(1, 'Shop name is required').max(60),
  bio: clearable(500, 'Bio'),
  city: clearable(60, 'City'),
  listed: z.boolean(),
  whatsapp,
  instagram,
  paymentNote: clearable(300, 'Payment note'),
  custom: z
    .object({
      accepting: z.boolean(),
      startingPrice: price.nullable(),
      note: clearable(300, 'Note'),
    })
    .partial(),
};

export const updateShopSchema = z
  .object(shopFields)
  .partial()
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'Send at least one field to change',
  });

export const listShopsQuery = z.object(pageQuery({ default: 12, max: 50 }));

export const offeringsSchema = z.object({
  offerings: z
    .array(
      z.object({
        design: objectId,
        price: z
          .number({
            error: (issue) => (issue.input === undefined ? 'Enter a price' : 'Enter a number'),
          })
          .int('Use whole rupees')
          .min(0, "Price can't be negative")
          .max(1_000_000, 'Price is too high'),
        deliveryDays: z
          .number({
            error: (issue) =>
              issue.input === undefined ? 'Enter delivery days' : 'Enter a number',
          })
          .int('Use whole days')
          .min(1, 'At least 1 day')
          .max(365, 'At most 365 days'),
        active: z.boolean().default(true),
      }),
      { error: 'Send the list of offerings (it can be empty)' },
    )
    .max(MAX_OFFERINGS, `At most ${MAX_OFFERINGS} designs`),
});
