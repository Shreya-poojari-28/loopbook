import { z } from 'zod';

/**
 * One "WhatsApp or Instagram" box, split the way the API wants it (same rules as
 * backend shop.validators.js). Returns { whatsapp } or { instagram }, or { error }.
 */
export function parseContact(raw) {
  const value = String(raw ?? '').trim();
  if (!value) return { error: 'Give your WhatsApp number or Instagram handle' };

  const looksLikeInstagram =
    value.startsWith('@') || /instagram\.com/i.test(value) || /[a-z_]/i.test(value);
  if (looksLikeInstagram) {
    const handle = value
      .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
      .replace(/^@/, '')
      .replace(/[/?#].*$/, '')
      .toLowerCase();
    return /^[a-z0-9._]{1,30}$/.test(handle)
      ? { instagram: handle }
      : { error: 'Enter your Instagram handle, e.g. @ananya.makes' };
  }

  const digits = value.replace(/[\s\-().+]/g, '');
  if (!/^\d+$/.test(digits) || digits.length < 8 || digits.length > 15) {
    return { error: 'Enter a phone number, e.g. +91 98765 43210' };
  }
  if (!value.startsWith('+') && digits.length <= 10) {
    return { error: 'Add the country code, e.g. +91 98765 43210' };
  }
  return { whatsapp: digits };
}

const optional = (max, label) =>
  z.string().trim().max(max, `${label} can be at most ${max} characters`);

export const requestSchema = z.object({
  name: z.string().trim().min(1, 'Your name is required').max(60, 'Name is too long'),
  contact: z.string().superRefine((value, ctx) => {
    const { error } = parseContact(value);
    if (error) ctx.addIssue({ code: 'custom', message: error });
  }),
  colour: optional(60, 'Colour'),
  size: optional(60, 'Size'),
  notes: optional(1000, 'Notes'),
});

export const emptyRequest = { name: '', contact: '', colour: '', size: '', notes: '' };

/** Body for POST /shops/:handle/requests; blank options are left out. */
export function toRequestBody(values, designId) {
  const { error, ...contact } = parseContact(values.contact);
  if (error) throw new Error(error);
  const options = {};
  for (const key of ['colour', 'size', 'notes']) {
    const text = values[key].trim();
    if (text) options[key] = text;
  }
  return { design: designId, customer: { name: values.name.trim(), ...contact }, options };
}

/** API field paths → form fields. */
export const SERVER_FIELDS = {
  'customer.name': 'name',
  'customer.whatsapp': 'contact',
  'customer.instagram': 'contact',
  customer: 'contact',
  'options.colour': 'colour',
  'options.size': 'size',
  'options.notes': 'notes',
};
