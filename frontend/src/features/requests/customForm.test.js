import { describe, expect, it } from 'vitest';
import {
  customField,
  customSchema,
  emptyCustom,
  photoProblem,
  todayIso,
  toCustomFormData,
} from './customForm.js';

const file = (name, type, size = 1000) => ({ name, type, size });

describe('custom request form', () => {
  it('checks photos like the API does', () => {
    expect(photoProblem(file('a.jpg', 'image/jpeg'))).toBeNull();
    expect(photoProblem(file('a.gif', 'image/gif'))).toBe('a.gif is not a JPG, PNG or WebP photo');
    expect(photoProblem(file('big.png', 'image/png', 6 * 1024 * 1024))).toBe(
      'big.png is over 5 MB',
    );
  });

  it('needs a description, a name and a contact; checks the link and the date', () => {
    const result = customSchema.safeParse({
      ...emptyCustom,
      description: 'A bear',
      link: 'pinterest',
      neededBy: '2000-01-01',
    });
    const messages = Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
    expect(messages).toEqual({
      description: 'Tell the maker a little more (at least 10 characters)',
      link: 'Paste a full link starting with https://',
      neededBy: 'The date has already passed',
      name: 'Your name is required',
      contact: 'Give your WhatsApp number or Instagram handle',
    });
    expect(
      customSchema
        .safeParse({ ...emptyCustom, neededBy: todayIso() })
        .error.issues.map((i) => i.path[0]),
    ).not.toContain('neededBy');
  });

  it('builds the multipart body, leaving blanks out', () => {
    const photo = new Blob(['x'], { type: 'image/png' });
    const data = toCustomFormData(
      {
        ...emptyCustom,
        description: ' A bear in my dog’s colours ',
        size: 'About 15 cm',
        budget: '700-1200',
        neededBy: '2027-02-14',
        name: 'Ananya',
        contact: '@ananya',
      },
      [photo],
    );
    expect([...data.keys()]).toEqual([
      'name',
      'instagram',
      'description',
      'size',
      'budgetMin',
      'budgetMax',
      'neededBy',
      'photos',
    ]);
    expect(data.get('description')).toBe('A bear in my dog’s colours');
    expect(data.get('budgetMin')).toBe('700');
    expect(data.get('budgetMax')).toBe('1200');
    expect(data.get('photos')).toBeInstanceOf(Blob);

    const upTo = toCustomFormData(
      { ...emptyCustom, budget: 'under-700', contact: '+91 98000 11111' },
      [],
    );
    expect(upTo.has('budgetMin')).toBe(false);
    expect(upTo.get('budgetMax')).toBe('700');
    expect(upTo.get('whatsapp')).toBe('919800011111');
  });

  it('maps API field names onto the form', () => {
    expect(customField('whatsapp')).toBe('contact');
    expect(customField('budgetMax')).toBe('budget');
    expect(customField('photos.1')).toBe('photos');
    expect(customField('description')).toBe('description');
    expect(customField('something')).toBeNull();
  });
});
