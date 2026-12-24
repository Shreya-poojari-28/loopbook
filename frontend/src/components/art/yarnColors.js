/** Yarn colours a drawing can be made in (the `--color-yarn-*` tokens in index.css). */
export const YARN_COLORS = ['pink', 'yellow', 'mint', 'lilac', 'orange', 'blue', 'cream'];

/** The same colour every time for the same person or shop. Cream is left out: it hides on cards. */
export function yarnFor(seed) {
  const colors = YARN_COLORS.filter((c) => c !== 'cream');
  let sum = 0;
  for (const char of String(seed)) sum = (sum * 31 + char.codePointAt(0)) % 9973;
  return colors[sum % colors.length];
}

export const yarn = (color) => `var(--color-yarn-${color})`;
