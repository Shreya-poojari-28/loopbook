/** Common yarn colours for the quick picks. Always shown with their names. */
export const YARN_PICKS = [
  { name: 'Pink', fill: 'var(--color-yarn-pink)' },
  { name: 'Red', fill: '#d9595c' },
  { name: 'Orange', fill: 'var(--color-yarn-orange)' },
  { name: 'Yellow', fill: 'var(--color-yarn-yellow)' },
  { name: 'Mint', fill: 'var(--color-yarn-mint)' },
  { name: 'Blue', fill: 'var(--color-yarn-blue)' },
  { name: 'Lilac', fill: 'var(--color-yarn-lilac)' },
  { name: 'Brown', fill: '#a87b5d' },
  { name: 'White', fill: '#ffffff' },
  { name: 'Black', fill: '#4a4143' },
];

const parts = (text) =>
  text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
const same = (name) => (part) => part.toLowerCase() === name.toLowerCase();

/** Whether a colour is one of the comma-separated colours in the box. */
export const hasColour = (text, name) => parts(text).some(same(name));

/** The text with a colour added at the end, or taken out. What people typed stays. */
export function toggleColour(text, name) {
  const list = parts(text);
  const next = list.some(same(name)) ? list.filter((p) => !same(name)(p)) : [...list, name];
  return next.join(', ');
}
