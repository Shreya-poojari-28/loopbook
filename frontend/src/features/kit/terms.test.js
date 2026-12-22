import { describe, expect, it } from 'vitest';
import { convertCode, convertText, explain, glossaryFor, tokenize } from './terms.js';

const token = (text, terms = 'US', own = []) => tokenize(text, terms, own).find((p) => p.base);

describe('crochet terms', () => {
  it('converts every US stitch to UK in one pass, so sc→dc never becomes tr', () => {
    expect(convertText('6 sc, 2 dc, hdc, tr, dtr, sl st, yo', 'US', 'UK')).toBe(
      '6 dc, 2 tr, htr, dtr, trtr, ss, yoh',
    );
    expect(convertText('6 dc, 2 tr, htr, ss, yoh', 'UK', 'US')).toBe('6 sc, 2 dc, hdc, sl st, yo');
    expect(convertCode('sc', 'US', 'US')).toBe('sc');
  });

  it('handles post stitches, "together" decreases and capitals', () => {
    expect(convertText('FPdc, BPsc, sc2tog, dc3tog', 'US', 'UK')).toBe(
      'FPtr, BPdc, dc2tog, tr3tog',
    );
    expect(convertText('SC in BLO. Sc, then sc.', 'US', 'UK')).toBe('DC in BLO. Dc, then dc.');
    expect(convertText('2-dc cluster in ch-sp', 'US', 'UK')).toBe('2-tr cluster in ch-sp');
  });

  it('leaves words and other stitches alone', () => {
    const text = 'Decrease evenly; 1st round; schedule; inc, dec, ch 3, miss 1 st';
    expect(convertText(text, 'US', 'UK')).toBe(
      'Decrease evenly; 1st round; schedule; inc, dec, ch 3, miss 1 st',
    );
  });

  it('explains stitches in the terms shown, naming the original when converted', () => {
    expect(explain(token('sc'), 'US', 'US')).toBe('single crochet');
    expect(explain(token('sc'), 'US', 'UK')).toBe('double crochet (US: sc)');
    expect(explain(token('FPdc'), 'US', 'UK')).toBe('front post treble crochet (US: FPdc)');
    expect(explain(token('sc2tog'), 'US', 'UK')).toBe(
      'double crochet, 2 together (a decrease) (US: sc2tog)',
    );
    // The design's own words win while nothing is converted.
    const own = { mr: 'magic ring: a loop you can pull closed', sc2tog: 'invisible decrease' };
    expect(explain(token('MR', 'US', ['mr']), 'US', 'US', own)).toBe(own.mr);
    expect(explain(token('sc2tog', 'US', ['sc2tog']), 'US', 'US', own)).toBe('invisible decrease');
    expect(explain(token('bobble', 'US', ['bobble']), 'US', 'UK', { bobble: '5 dc cluster' })).toBe(
      '5 dc cluster',
    );
  });

  it('builds a glossary from the design’s list and the stitches its rows use', () => {
    const pattern = {
      abbreviations: [{ code: 'MR', meaning: 'magic ring' }],
      sections: [
        {
          title: 'A',
          rows: [
            { label: 'R1', text: '6 sc in MR' },
            { label: 'R2', text: 'inc x6' },
          ],
        },
      ],
    };
    expect(glossaryFor(pattern, 'US', 'US')).toEqual([
      { code: 'MR', meaning: 'magic ring' },
      { code: 'sc', meaning: 'single crochet' },
      { code: 'inc', meaning: 'increase: 2 stitches in one stitch' },
    ]);
    expect(glossaryFor(pattern, 'US', 'UK')[1]).toEqual({
      code: 'dc',
      meaning: 'double crochet (US: sc)',
    });
  });
});
