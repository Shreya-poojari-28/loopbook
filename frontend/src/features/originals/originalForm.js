import { z } from 'zod';
import {
  checkTogether,
  emptyDesign,
  fields,
  toApiBody,
  toFormValues,
} from '@/features/admin/designEditor/designForm.js';

const omit = (obj, keys) =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));

/** Library sharing: while it's waiting or approved there's nothing to choose. */
export const isShared = (design) => ['pending', 'approved'].includes(design?.review);

const count = (label, min, max) =>
  z
    .string()
    .trim()
    .min(1, `Enter ${label}`)
    .refine((v) => /^\d+$/.test(v), 'Use a whole number')
    .refine((v) => Number(v) >= min && Number(v) <= max, `Between ${min} and ${max}`);

const originalFields = fields.omit({ slug: true, credit: true }).extend({
  price: count('your price', 0, 1_000_000),
  deliveryDays: count('the days you need', 1, 365),
  share: z.enum(['shop', 'library']),
  patternPrivate: z.boolean(),
});

/** Form values → `{ body, share }`: the POST / PATCH /designs/mine body and the sharing choice. */
export const originalFormSchema = originalFields
  .superRefine((v, ctx) => checkTogether({ ...v, credit: { name: '', url: '' } }, ctx))
  .transform((v) => {
    const body = omit(toApiBody({ ...v, slug: '', credit: { name: '', url: '' } }), [
      'slug',
      'credit',
      'share',
      'patternPrivate',
    ]);
    return {
      ...body,
      price: Number(v.price),
      deliveryDays: Number(v.deliveryDays),
      // Shared designs always show their pattern; the API refuses to hide it.
      ...(v.share === 'library' ? {} : { patternPrivate: v.patternPrivate }),
      share: v.share,
    };
  });

export function emptyOriginal() {
  return {
    ...omit(emptyDesign(), ['slug', 'credit']),
    price: '',
    deliveryDays: '',
    share: 'shop',
    patternPrivate: true,
  };
}

export function toOriginalValues(design) {
  return {
    ...omit(toFormValues(design), ['slug', 'credit']),
    price: design.price == null ? '' : String(design.price),
    deliveryDays: design.deliveryDays == null ? '' : String(design.deliveryDays),
    share: design.visibility === 'library' ? 'library' : 'shop',
    patternPrivate: design.patternPrivate ?? true,
  };
}

const DAY_MS = 86_400_000;

/**
 * "Turn into a design": a finished custom order can become an original. Null when it can't,
 * or a reason to show instead.
 */
export function orderProblem(request) {
  if (request.type !== 'custom' || request.status !== 'finished') {
    return 'Only delivered custom orders can be turned into a design.';
  }
  return null;
}

/**
 * New-design values from a finished custom order: the agreed price and the days it took
 * (accepted → agreed date), as the API fills them in. Nothing of the customer's (their photos
 * and description stay theirs).
 */
export function fromOrderValues(request) {
  const acceptedAt = request.timeline?.find((t) => t.status === 'accepted')?.at;
  const agreed = request.custom?.agreedDate;
  const took =
    acceptedAt && agreed
      ? Math.min(365, Math.max(1, Math.ceil((new Date(agreed) - new Date(acceptedAt)) / DAY_MS)))
      : (request.deliveryDays ?? null);
  return {
    ...emptyOriginal(),
    price: request.price == null ? '' : String(request.price),
    deliveryDays: took == null ? '' : String(took),
  };
}

/** Where a design stands with the library, for its chip and help text. */
export function libraryState(design) {
  if (design.visibility !== 'library') {
    return design.review === 'rejected'
      ? { label: 'Library: not approved', tone: 'bad' }
      : { label: 'Only my shop', tone: 'neutral' };
  }
  if (design.review === 'pending') return { label: 'Library: waiting for review', tone: 'warn' };
  if (design.review === 'approved') return { label: 'In the library', tone: 'accent' };
  return { label: 'Only my shop', tone: 'neutral' };
}
