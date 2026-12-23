import { z } from 'zod';

import { objectId } from './common.validators.js';
import { instagram, whatsapp } from './shop.validators.js';

const optionalText = (max, label) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be at most ${max} characters`)
    .optional()
    .transform((value) => value || undefined);

export const customerSchema = z
  .object({
    name: z.string().trim().min(1, 'Your name is required').max(60, 'Name is too long'),
    whatsapp: whatsapp.optional(),
    instagram: instagram.optional(),
  })
  .refine((c) => c.whatsapp || c.instagram, {
    message: 'Give your WhatsApp number or Instagram handle so the maker can reach you',
    path: ['whatsapp'],
  });

/** POST /shops/:handle/requests */
export const createRequestSchema = z.object({
  design: objectId,
  customer: customerSchema,
  options: z
    .object({
      colour: optionalText(60, 'Colour'),
      size: optionalText(60, 'Size'),
      notes: optionalText(1000, 'Notes'),
    })
    .default({}),
});

// ---------- crocheter inbox ----------

const GROUPS = {
  new: ['sent'],
  active: ['accepted', 'paid', 'in_progress', 'shipped'],
  done: ['finished', 'declined', 'cancelled'],
};
const STATUSES = [
  'sent',
  'accepted',
  'paid',
  'in_progress',
  'shipped',
  'finished',
  'declined',
  'cancelled',
];
const emptyToUndefined = (value) => (value === '' ? undefined : value);

const paging = {
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1000).default(1)),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(50).default(20)),
};

/** GET /requests/mine */
export const mineQuery = z.object(paging);

/** ?status=new  ?status=accepted,paid  ?status=active&status=declined → list of statuses */
export const inboxQuery = z
  .object({
    status: z.preprocess(
      emptyToUndefined,
      z
        .union([z.string(), z.array(z.string())])
        .transform((value, ctx) => {
          const out = new Set();
          for (const part of [value].flat().flatMap((v) => v.split(','))) {
            const key = part.trim().toLowerCase();
            if (!key) continue;
            if (GROUPS[key]) GROUPS[key].forEach((s) => out.add(s));
            else if (STATUSES.includes(key)) out.add(key);
            else {
              ctx.addIssue({
                code: 'custom',
                message: `Use new, active, done or a status: ${STATUSES.join(', ')}`,
              });
              return z.NEVER;
            }
          }
          return [...out];
        })
        .optional(),
    ),
    ...paging,
  })
  .transform(({ status, page, limit }) => ({ statuses: status, page, limit }));

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/** PATCH /requests/:id/status */
export const statusChangeSchema = z.object({
  status: z.enum(
    STATUSES.filter((s) => s !== 'sent'),
    { error: `Use one of: ${STATUSES.filter((s) => s !== 'sent').join(', ')}` },
  ),
  note: z
    .string()
    .trim()
    .max(300, 'Note can be at most 300 characters')
    .optional()
    .transform((value) => value || undefined),
  // Custom requests, on accept: what was agreed in the chat.
  price: z.number().int('Use whole rupees').min(0).max(1_000_000).optional(),
  agreedDate: z.coerce
    .date({ error: 'Enter a date, e.g. 2027-01-20' })
    .refine((d) => d >= startOfToday(), 'The date has already passed')
    .optional(),
});

const rowKeys = z
  .array(z.string().trim().min(1).max(110), {
    error: 'Send a list of row labels, e.g. ["Head-R1"]',
  })
  .max(25_000);

/** PATCH /requests/:id/progress: { add?, remove? } or { set } */
export const progressSchema = z
  .object({ add: rowKeys.optional(), remove: rowKeys.optional(), set: rowKeys.optional() })
  .refine((b) => b.add || b.remove || b.set, { message: 'Send add, remove or set' })
  .refine((b) => !(b.set && (b.add || b.remove)), {
    message: 'Use set on its own, or add / remove',
    path: ['set'],
  });

// ---------- custom requests (multipart form: every value arrives as text) ----------

const blank = (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value);
const formText = (max, label) =>
  z.preprocess(
    blank,
    z.string().trim().max(max, `${label} can be at most ${max} characters`).optional(),
  );
const rupees = (label) =>
  z.preprocess(
    blank,
    z.coerce
      .number({ error: `${label}: enter a number` })
      .int('Use whole rupees')
      .min(0, `${label} can't be negative`)
      .max(1_000_000, `${label} is too high`)
      .optional(),
  );

/** POST /shops/:handle/custom-requests. Photos come separately in req.files. */
export const customRequestSchema = z
  .object({
    name: z.preprocess(
      blank,
      z.string({ error: 'Your name is required' }).trim().max(60, 'Name is too long'),
    ),
    whatsapp: z.preprocess(blank, whatsapp.optional()),
    instagram: z.preprocess(blank, instagram.optional()),
    description: z.preprocess(
      blank,
      z
        .string({ error: 'Describe what you would like' })
        .trim()
        .min(10, 'Tell the maker a little more (at least 10 characters)')
        .max(2000, 'Description can be at most 2000 characters'),
    ),
    // A Pinterest pin, Instagram post or similar.
    link: z.preprocess(
      blank,
      z
        .url({ protocol: /^https?$/, error: 'Paste a full link starting with https://' })
        .max(500)
        .optional(),
    ),
    colours: formText(100, 'Colours'),
    size: formText(100, 'Size'),
    budgetMin: rupees('Budget from'),
    budgetMax: rupees('Budget up to'),
    neededBy: z.preprocess(
      blank,
      z.coerce
        .date({ error: 'Enter a date, e.g. 2027-02-14' })
        .refine((d) => d >= startOfToday(), 'The date has already passed')
        .optional(),
    ),
  })
  .refine((b) => b.whatsapp || b.instagram, {
    message: 'Give your WhatsApp number or Instagram handle so the maker can reach you',
    path: ['whatsapp'],
  })
  .refine(
    (b) => b.budgetMin === undefined || b.budgetMax === undefined || b.budgetMin <= b.budgetMax,
    {
      message: 'Must be at least the "from" amount',
      path: ['budgetMax'],
    },
  );

/**
 * POST /requests/:id/to-design. Just the basics; the rest is filled in later in the editor.
 * Full checks happen with the original-design schema once the order's price is added.
 */
export const toDesignSchema = z.object({
  title: z
    .string({ error: 'Give the design a title' })
    .trim()
    .min(1, 'Give the design a title')
    .max(100),
  category: objectId,
  difficulty: z.enum(['beginner', 'easy', 'intermediate', 'advanced']).default('easy'),
  description: z.string().trim().max(5000).optional(),
  // Photos of the finished piece (signed uploads), not the customer's references.
  images: z.array(z.unknown()).max(6).optional(),
  price: z.unknown().optional(),
  deliveryDays: z.unknown().optional(),
});
