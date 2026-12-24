import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/*
 * The browser audit can't run in jsdom, so this checks the tokens themselves: every text
 * colour on every background it's used on (WCAG AA: 4.5:1 for text, 3:1 for field borders).
 */
const css = readFileSync('src/index.css', 'utf8');

function tokens(selector) {
  const block = css.slice(css.indexOf(`${selector} {`)).split('\n}')[0];
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex]),
  );
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const PAGE = ['bg', 'surface', 'sunk'];
const TINTS = ['blush', 'butter', 'peach', 'sky', 'accent-soft', 'info-soft'];
const TEXT_ON = {
  ink: [...PAGE, ...TINTS],
  muted: [...PAGE, ...TINTS],
  accent: [...PAGE, 'accent-soft', 'butter', 'sky'],
  warn: [...PAGE, 'warn-soft'],
  info: [...PAGE, 'info-soft'],
  bad: [...PAGE, 'bad-soft'],
  'accent-ink': ['accent'],
};

describe.each([
  ['light', ':root'],
  ['dark', ":root[data-theme='dark']"],
])('%s theme colours', (_, selector) => {
  const t = tokens(selector);

  it.each(Object.entries(TEXT_ON))('%s text is readable', (text, backgrounds) => {
    const tooFaint = backgrounds
      .map((bg) => [bg, contrast(t[text], t[bg])])
      .filter(([, ratio]) => !(ratio >= 4.5));
    expect(tooFaint).toEqual([]);
  });

  it('field borders stand out', () => {
    for (const bg of PAGE) expect(contrast(t['field-line'], t[bg])).toBeGreaterThanOrEqual(3);
  });

  it('has every yarn colour readable under yarn-ink', () => {
    const yarns = tokens('@theme static');
    for (const [name, hex] of Object.entries(yarns)) {
      if (name === 'color-yarn-ink') continue;
      expect(contrast(yarns['color-yarn-ink'], hex), name).toBeGreaterThanOrEqual(4.5);
    }
  });
});
