import { z } from 'zod';
import { parseContact } from './requestForm.js';

export const PHOTO_LIMITS = Object.freeze({
  files: 3,
  bytes: 5 * 1024 * 1024,
  types: ['image/jpeg', 'image/png', 'image/webp'],
});

/** Why a picked file can't be used, or null. Same limits as the API (refUpload). */
export function photoProblem(file) {
  if (!PHOTO_LIMITS.types.includes(file.type)) {
    return `${file.name} is not a JPG, PNG or WebP photo`;
  }
  if (file.size > PHOTO_LIMITS.bytes) return `${file.name} is over 5 MB`;
  return null;
}

/** Budget choices → budgetMin / budgetMax in whole rupees. */
export const BUDGETS = [
  { value: 'under-700', label: 'Up to ₹700', max: 700 },
  { value: '700-1200', label: '₹700 – ₹1,200', min: 700, max: 1200 },
  { value: '1200-2000', label: '₹1,200 – ₹2,000', min: 1200, max: 2000 },
  { value: 'over-2000', label: 'Over ₹2,000', min: 2000 },
];

/** "2026-12-22" for today in the reader's time zone (min for the date input). */
export function todayIso(now = new Date()) {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

const text = (max, label) =>
  z.string().trim().max(max, `${label} can be at most ${max} characters`);

export const customSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Describe what you’d like')
    .min(10, 'Tell the maker a little more (at least 10 characters)')
    .max(2000, 'Description can be at most 2000 characters'),
  link: z
    .string()
    .trim()
    .max(500, 'Link is too long')
    .refine(
      (v) => !v || /^https?:\/\/\S+\.\S+/i.test(v),
      'Paste a full link starting with https://',
    ),
  size: text(100, 'Size'),
  colours: text(100, 'Colours'),
  budget: z.string(),
  neededBy: z.string().refine((v) => !v || v >= todayIso(), 'The date has already passed'),
  name: z.string().trim().min(1, 'Your name is required').max(60, 'Name is too long'),
  contact: z.string().superRefine((value, ctx) => {
    const { error } = parseContact(value);
    if (error) ctx.addIssue({ code: 'custom', message: error });
  }),
});

export const emptyCustom = {
  description: '',
  link: '',
  size: '',
  colours: '',
  budget: '',
  neededBy: '',
  name: '',
  contact: '',
};

/** Multipart body for POST /shops/:handle/custom-requests: text fields plus "photos". */
export function toCustomFormData(values, photos) {
  const data = new FormData();
  const put = (key, value) => {
    const v = typeof value === 'string' ? value.trim() : value;
    if (v !== '' && v != null) data.append(key, String(v));
  };
  put('name', values.name);
  const { whatsapp, instagram } = parseContact(values.contact);
  put('whatsapp', whatsapp);
  put('instagram', instagram);
  put('description', values.description);
  put('link', values.link);
  put('size', values.size);
  put('colours', values.colours);
  const budget = BUDGETS.find((b) => b.value === values.budget);
  put('budgetMin', budget?.min);
  put('budgetMax', budget?.max);
  put('neededBy', values.neededBy);
  for (const photo of photos) data.append('photos', photo);
  return data;
}

/** API field names → form fields. Photo errors ("photos", "photos.1") go to the photo picker. */
export function customField(path) {
  if (path === 'whatsapp' || path === 'instagram') return 'contact';
  if (path === 'budgetMin' || path === 'budgetMax') return 'budget';
  if (path === 'photos' || path.startsWith('photos.')) return 'photos';
  return path in emptyCustom ? path : null;
}
