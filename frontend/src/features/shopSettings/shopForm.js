import { z } from 'zod';

export const HANDLE_PATTERN = /^(?=.{3,30}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

const text = (max, label) =>
  z.string().trim().max(max, `${label} can be at most ${max} characters`);

const wholeRupees = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d+$/.test(v), 'Use whole rupees, e.g. 600')
  .refine((v) => v === '' || Number(v) <= 1_000_000, 'That price is too high');

export const shopSchema = z.object({
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Pick a handle for your shop link')
    .regex(HANDLE_PATTERN, 'Use 3–30 lowercase letters, numbers and single hyphens'),
  displayName: z.string().trim().min(1, 'Enter your shop name').max(60, 'At most 60 characters'),
  listed: z.boolean(),
  city: text(60, 'City'),
  bio: text(500, 'About'),
  whatsapp: text(30, 'WhatsApp number'),
  instagram: text(60, 'Instagram'),
  paymentNote: text(300, 'Payment note'),
  custom: z.object({
    accepting: z.boolean(),
    startingPrice: wholeRupees,
    note: text(300, 'Note'),
  }),
});

/** Field names as the API sends them in validation errors. */
export const SHOP_FIELDS = [
  'handle',
  'displayName',
  'listed',
  'city',
  'bio',
  'whatsapp',
  'instagram',
  'paymentNote',
  'custom.accepting',
  'custom.startingPrice',
  'custom.note',
];

/** "my shop" → "my-shop": a handle suggestion from the shop name. */
export function suggestHandle(name) {
  return (name ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
    .replace(/-+$/, '');
}

/** The own shop (or null before setup) as form values. */
export function toShopForm(shop, accountName = '') {
  return {
    handle: shop?.handle ?? '',
    displayName: shop?.displayName ?? accountName,
    listed: shop?.listed ?? true,
    city: shop?.city ?? '',
    bio: shop?.bio ?? '',
    whatsapp: shop?.whatsapp ? `+${shop.whatsapp}` : '',
    instagram: shop?.instagram ? `@${shop.instagram}` : '',
    paymentNote: shop?.paymentNote ?? '',
    custom: {
      accepting: shop?.custom?.accepting ?? false,
      startingPrice: shop?.custom?.startingPrice != null ? String(shop.custom.startingPrice) : '',
      note: shop?.custom?.note ?? '',
    },
  };
}

/** Form values (already parsed by shopSchema) as the PATCH body; empty text clears a field. */
export function toShopBody(values) {
  const orNull = (v) => (v ? v : null);
  return {
    handle: values.handle,
    displayName: values.displayName,
    listed: values.listed,
    city: orNull(values.city),
    bio: orNull(values.bio),
    whatsapp: orNull(values.whatsapp),
    instagram: orNull(values.instagram),
    paymentNote: orNull(values.paymentNote),
    custom: {
      accepting: values.custom.accepting,
      startingPrice: values.custom.startingPrice ? Number(values.custom.startingPrice) : null,
      note: orNull(values.custom.note),
    },
  };
}

const count = (label) =>
  z
    .string()
    .trim()
    .min(1, `Enter ${label}`)
    .refine((v) => /^\d+$/.test(v), 'Use a whole number');

export const offeringsSchema = z.object({
  offerings: z
    .array(
      z.object({
        design: z.object({ id: z.string() }).passthrough(),
        price: count('a price').refine((v) => Number(v) <= 1_000_000, 'Too high'),
        deliveryDays: count('the days').refine(
          (v) => Number(v) >= 1 && Number(v) <= 365,
          'Between 1 and 365 days',
        ),
        active: z.boolean(),
        available: z.boolean(),
        designStatus: z.string().optional(),
      }),
    )
    .max(200, 'At most 200 designs'),
});

/** Offerings from the API as form rows. */
export function toOfferingRows(offerings = []) {
  return offerings.map((o) => ({
    design: o.design,
    price: String(o.price),
    deliveryDays: String(o.deliveryDays),
    active: o.active,
    available: o.available,
    ...(o.designStatus ? { designStatus: o.designStatus } : {}),
  }));
}

/** A design card picked from the library, as a new row. */
export const newOfferingRow = (design) => ({
  design,
  price: '',
  deliveryDays: '',
  active: true,
  available: true,
});

export function toOfferingsBody(rows) {
  return rows.map((r) => ({
    design: r.design.id,
    price: Number(r.price),
    deliveryDays: Number(r.deliveryDays),
    active: r.active,
  }));
}

/** Why a row isn't in the public shop, or null when it is. */
export function offeringNote(row) {
  if (!row.design.title) return 'This design was removed. Take it out of your list.';
  if (row.designStatus === 'draft') return 'Draft: shows in your shop once you publish it.';
  if (!row.available) return 'No longer in the library, so it’s not shown in your shop.';
  if (!row.active) return 'Hidden from your shop.';
  return null;
}
