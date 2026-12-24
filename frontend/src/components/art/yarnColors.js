/** Yarn colours a drawing can be made in (the `--color-yarn-*` tokens in index.css). */
export const YARN_COLORS = ['pink', 'yellow', 'mint', 'lilac', 'orange', 'blue', 'cream'];

export const yarn = (color) => `var(--color-yarn-${color})`;
