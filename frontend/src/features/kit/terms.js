/**
 * Crochet stitch terms. US and UK patterns use the same words for different stitches:
 * US sc (single crochet) is UK dc (double crochet), US dc is UK tr, and so on.
 */

/** Standard abbreviations and what they mean, per terminology. */
export const GLOSSARY = {
  US: {
    ch: 'chain',
    'sl st': 'slip stitch',
    sc: 'single crochet',
    hdc: 'half double crochet',
    dc: 'double crochet',
    tr: 'treble crochet',
    dtr: 'double treble crochet',
    inc: 'increase: 2 stitches in one stitch',
    dec: 'decrease: 2 stitches worked together',
    yo: 'yarn over',
    st: 'stitch',
    sts: 'stitches',
    sp: 'space',
    rep: 'repeat',
    rnd: 'round',
    mr: 'magic ring',
    blo: 'back loop only',
    flo: 'front loop only',
  },
  UK: {
    ch: 'chain',
    ss: 'slip stitch',
    dc: 'double crochet',
    htr: 'half treble crochet',
    tr: 'treble crochet',
    dtr: 'double treble crochet',
    trtr: 'triple treble crochet',
    inc: 'increase: 2 stitches in one stitch',
    dec: 'decrease: 2 stitches worked together',
    yoh: 'yarn over hook',
    st: 'stitch',
    sts: 'stitches',
    sp: 'space',
    rep: 'repeat',
    rnd: 'round',
    mr: 'magic ring',
    blo: 'back loop only',
    flo: 'front loop only',
  },
};

// Skip / miss stays as written: "miss" is also an ordinary English word in notes.
const US_TO_UK = {
  'sl st': 'ss',
  sc: 'dc',
  hdc: 'htr',
  dc: 'tr',
  tr: 'dtr',
  dtr: 'trtr',
  yo: 'yoh',
};
const UK_TO_US = Object.fromEntries(Object.entries(US_TO_UK).map(([us, uk]) => [uk, us]));

/** The same stitch in the other terms: convertCode('sc', 'US', 'UK') → 'dc'. */
export function convertCode(code, from, to) {
  const key = code.toLowerCase();
  if (from === to) return key;
  return (from === 'US' ? US_TO_UK : UK_TO_US)[key] ?? key;
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Splits text into plain strings and stitch tokens. Known codes are the glossary's plus the
 * design's own (`extraCodes`). A token may have a front/back post prefix (FPdc) and a
 * "together" suffix (sc2tog). Matching ignores case; tokens never start or end inside a word (hyphens
 * are fine: "ch-sp", "2-dc cluster").
 */
export function tokenize(text, terms, extraCodes = []) {
  const known = Object.keys(GLOSSARY[terms]);
  // "sc2tog" or "FPdc" in the design's list are standard stitches the pattern already matches.
  const isVariant = (code) => {
    const m = code.match(/^(?:fp|bp)?(.+?)(?:\d+tog)?$/);
    return m && m[1] !== code && known.includes(m[1]);
  };
  const extra = extraCodes.map((c) => c.toLowerCase()).filter((c) => !isVariant(c));
  const codes = [...new Set([...known, ...extra])]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escape);
  const pattern = new RegExp(`(?<![\\w])(FP|BP)?(${codes.join('|')})(\\d+tog)?(?![\\w])`, 'gi');

  const parts = [];
  let last = 0;
  for (const match of String(text ?? '').matchAll(pattern)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const [original, prefix = '', base, suffix = ''] = match;
    parts.push({ original, prefix, base, suffix });
    last = match.index + original.length;
  }
  if (last < String(text ?? '').length) parts.push(text.slice(last));
  return parts;
}

/** Keeps the writer's capitals: "SC" → "DC", "Sc" → "Dc", "sc" → "dc". */
function matchCase(original, next) {
  if (original === original.toUpperCase() && /[a-z]/i.test(original)) return next.toUpperCase();
  if (original[0] === original[0].toUpperCase()) return next[0].toUpperCase() + next.slice(1);
  return next;
}

/** A token as shown in `to` terms: "sc2tog" (US) → "dc2tog" (UK). */
export function showToken(token, from, to) {
  return `${token.prefix}${matchCase(token.base, convertCode(token.base, from, to))}${token.suffix}`;
}

/** The whole text in `to` terms. */
export function convertText(text, from, to, extraCodes = []) {
  return tokenize(text, from, extraCodes)
    .map((part) => (typeof part === 'string' ? part : showToken(part, from, to)))
    .join('');
}

/**
 * What a token means, in the terms shown. `own` is the design's { code: meaning } (written in
 * `from` terms). Converted stitches also say what the pattern originally called them.
 */
export function explain(token, from, to, own = {}) {
  const base = token.base.toLowerCase();
  const shown = convertCode(base, from, to);
  const whole = own[token.original.toLowerCase()];
  // The design's own words for exactly this code ("sc2tog") win while nothing is converted.
  if (from === to && whole) return whole;
  const ownMeaning = own[base];
  let meaning =
    from === to
      ? (ownMeaning ?? GLOSSARY[from][base])
      : (GLOSSARY[to][shown] ?? ownMeaning ?? GLOSSARY[from][base]);
  if (!meaning) return null;
  if (token.prefix)
    meaning = `${token.prefix.toUpperCase() === 'FP' ? 'front' : 'back'} post ${meaning}`;
  const together = token.suffix.match(/^(\d+)tog$/i);
  if (together) meaning = `${meaning}, ${together[1]} together (a decrease)`;
  if (shown !== base) meaning = `${meaning} (${from}: ${token.original})`;
  return meaning;
}

/**
 * Glossary for a pattern in `to` terms: the design's own abbreviations, then any standard
 * stitch the rows use that the design didn't list. [{ code, meaning }]
 */
export function glossaryFor(pattern, from, to) {
  const own = Object.fromEntries(
    (pattern?.abbreviations ?? []).map((a) => [a.code.toLowerCase(), a.meaning]),
  );
  const ownCodes = Object.keys(own);
  const tokenOf = (code) => {
    const [only] = tokenize(code, from, ownCodes);
    return only && typeof only !== 'string' && only.original === code
      ? only
      : { original: code, prefix: '', base: code, suffix: '' };
  };

  const entries = new Map();
  for (const a of pattern?.abbreviations ?? []) entries.set(a.code.toLowerCase(), tokenOf(a.code));
  for (const section of pattern?.sections ?? []) {
    for (const row of section.rows) {
      for (const part of tokenize(row.text, from, ownCodes)) {
        if (typeof part === 'string') continue;
        const key = part.original.toLowerCase();
        if (!entries.has(key)) entries.set(key, part);
      }
    }
  }
  return [...entries.values()]
    .map((token) => ({
      code: showToken(token, from, to),
      meaning:
        from === to
          ? (own[token.original.toLowerCase()] ?? explain(token, from, to, own))
          : explain(token, from, to, own),
    }))
    .filter((e) => e.meaning);
}

export const TERMS_KEY = 'loopbook:terms';

/** The reader's chosen terms (US / UK), remembered on this device; null if never chosen. */
export function loadTermsPreference() {
  try {
    const saved = localStorage.getItem(TERMS_KEY);
    return saved === 'US' || saved === 'UK' ? saved : null;
  } catch {
    return null;
  }
}

export function saveTermsPreference(terms) {
  try {
    localStorage.setItem(TERMS_KEY, terms);
  } catch {
    // Storage blocked: the choice lasts for this visit.
  }
}
