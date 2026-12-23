import axe from 'axe-core';
import { expect } from 'vitest';

/**
 * Runs axe on the rendered page and fails with a readable list of problems.
 * jsdom doesn't lay out or paint, so colour contrast is left to the browser audit; embedded
 * frames (the YouTube player) can't be entered in jsdom either.
 */
export async function expectNoA11yViolations(root = document.body) {
  const { violations } = await axe.run(root, {
    rules: { 'color-contrast': { enabled: false } },
    resultTypes: ['violations'],
    iframes: false,
  });
  const problems = violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id}: ${v.help} → ${n.html.slice(0, 120)}`),
  );
  expect(problems).toEqual([]);
}
