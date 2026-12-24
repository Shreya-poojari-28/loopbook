import { rowUsed } from './designForm.js';

const text = (value) => Boolean(String(value ?? '').trim());

/** The parts of the form in order. `watch`: the fields that decide whether it's filled in. */
export const FORM_PARTS = [
  { id: 'photos', label: 'Photos', watch: ['images'], filled: (images) => images?.length > 0 },
  {
    id: 'basics',
    label: 'Basics',
    watch: ['title', 'category', 'difficulty'],
    filled: (...values) => values.every(text),
  },
  {
    id: 'materials',
    label: 'Materials',
    watch: ['materials'],
    filled: (materials) => Boolean(materials?.some((m) => text(m.item))),
  },
  { id: 'video', label: 'Video', watch: ['video.youtube'], filled: text },
  {
    id: 'pattern',
    label: 'Pattern',
    watch: ['pattern.sections'],
    filled: (sections) => Boolean(sections?.some((s) => s.rows?.some(rowUsed))),
  },
  {
    id: 'price',
    label: 'Price',
    watch: ['price', 'deliveryDays'],
    filled: (...values) => values.every(text),
    originalOnly: true,
  },
];
