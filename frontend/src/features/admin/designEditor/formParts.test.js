import { describe, expect, it } from 'vitest';
import { emptyDesign, emptyRow } from './designForm.js';
import { FORM_PARTS, materialKind } from './formParts.js';

const filled = (id, ...values) => FORM_PARTS.find((p) => p.id === id).filled(...values);

describe('form parts', () => {
  it('starts with nothing filled in', () => {
    const blank = emptyDesign();
    expect(filled('photos', blank.images)).toBe(false);
    expect(filled('basics', blank.title, blank.category, blank.difficulty)).toBe(false);
    expect(filled('materials', blank.materials)).toBe(false);
    expect(filled('video', blank.video.youtube)).toBe(false);
    expect(filled('pattern', blank.pattern.sections)).toBe(false);
  });

  it('counts a part once what matters in it is there', () => {
    expect(filled('basics', 'Bee', 'c1', '')).toBe(false);
    expect(filled('basics', 'Bee', 'c1', 'easy')).toBe(true);
    expect(filled('materials', [{ item: '', quantity: '60 g' }])).toBe(false);
    expect(filled('pattern', [{ rows: [{ ...emptyRow(), text: '6 sc' }] }])).toBe(true);
    expect(filled('price', '699', '')).toBe(false);
    expect(filled('price', '0', '5')).toBe(true);
  });
});

describe('materialKind', () => {
  it.each([
    ['DK cotton, mustard', 'yarn'],
    ['', 'yarn'],
    ['4 mm hook', 'hook'],
    ['Tapestry needle', 'hook'],
    ['Safety eyes', 'button'],
    ['Wooden Buttons', 'button'],
    ['String', 'yarn'],
  ])('%s → %s', (item, kind) => expect(materialKind(item)).toBe(kind));
});
