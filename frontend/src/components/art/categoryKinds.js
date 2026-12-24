import { yarnFor } from './yarnColors.js';

/** The drawing and yarn colour for each kind of design, by a word in the category's address. */
const KINDS = [
  { kind: 'keychain', color: 'yellow', words: ['keychain', 'keychains', 'keyring', 'charms'] },
  { kind: 'toy', color: 'pink', words: ['amigurumi', 'toy', 'toys', 'dolls', 'plushies'] },
  { kind: 'bag', color: 'orange', words: ['bag', 'bags', 'purses', 'pouches'] },
  { kind: 'top', color: 'blue', words: ['top', 'tops', 'sweaters', 'cardigans', 'clothes'] },
  { kind: 'blanket', color: 'mint', words: ['blanket', 'blankets', 'throws'] },
  { kind: 'hat', color: 'lilac', words: ['accessories', 'hat', 'hats', 'scarves'] },
  { kind: 'home', color: 'pink', words: ['home', 'decor', 'plants'] },
];

/** `{ kind, color }`; a category added later gets a ball of yarn in a colour of its own. */
export function categoryKind(slug) {
  const words = slug.split('-');
  const known = KINDS.find((k) => k.words.some((w) => words.includes(w)));
  return known ?? { kind: 'yarn', color: yarnFor(slug) };
}
