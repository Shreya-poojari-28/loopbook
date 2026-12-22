import { describe, expect, it } from 'vitest';
import { parseContact, requestSchema, toRequestBody } from './requestForm.js';

describe('parseContact', () => {
  it('reads WhatsApp numbers the way the API does', () => {
    expect(parseContact('+91 98765-43210')).toEqual({ whatsapp: '919876543210' });
    expect(parseContact('919876543210')).toEqual({ whatsapp: '919876543210' });
    expect(parseContact('98765 43210').error).toMatch(/country code/);
    expect(parseContact('+91 123').error).toMatch(/phone number/);
  });

  it('reads Instagram handles and links', () => {
    expect(parseContact('@Ananya.Makes')).toEqual({ instagram: 'ananya.makes' });
    expect(parseContact('https://www.instagram.com/ananya_makes/?hl=en')).toEqual({
      instagram: 'ananya_makes',
    });
    expect(parseContact('ananya makes').error).toMatch(/Instagram handle/);
    expect(parseContact('  ').error).toMatch(/WhatsApp number or Instagram/);
  });
});

describe('request form', () => {
  it('needs a name and a way to reach the customer', () => {
    const result = requestSchema.safeParse({
      name: ' ',
      contact: '',
      colour: '',
      size: '',
      notes: '',
    });
    const fields = result.error.issues.map((i) => i.path[0]);
    expect(fields).toEqual(['name', 'contact']);
  });

  it('builds the API body and leaves blank options out', () => {
    expect(
      toRequestBody(
        { name: ' Ananya ', contact: '@ananya', colour: ' pink ', size: '', notes: '' },
        'd1',
      ),
    ).toEqual({
      design: 'd1',
      customer: { name: 'Ananya', instagram: 'ananya' },
      options: { colour: 'pink' },
    });
  });
});
