import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/** Netlify settings: ../netlify.toml, and public/_redirects + public/_headers (copied into dist/). */
const read = (path) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8').replaceAll('\r\n', '\n');
const rules = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

describe('Netlify deploy config', () => {
  it('builds frontend/ with Node 24 into dist, against the live API', () => {
    const toml = read('../../netlify.toml');
    expect(toml).toMatch(/^\s*base = "frontend"$/m);
    expect(toml).toMatch(/^\s*command = "npm run build"$/m);
    expect(toml).toMatch(/^\s*publish = "dist"$/m);
    expect(toml).toMatch(/^\s*NODE_VERSION = "24"$/m);

    const apiUrl = /^\s*VITE_API_URL = "(.+)"$/m.exec(toml)?.[1];
    expect(apiUrl).toBeDefined();
    const url = new URL(apiUrl);
    expect(url.protocol).toBe('https:');
    expect(url.pathname).toBe('/api/v1');
  });

  it('serves index.html for every app route, so deep links survive a reload', () => {
    // One rule, without "!": files that exist (assets, favicon) still win over it.
    expect(rules(read('../public/_redirects'))).toEqual([
      expect.stringMatching(/^\/\*\s+\/index\.html\s+200$/),
    ]);
  });

  it('caches hashed assets for a year, but not index.html', () => {
    const headers = read('../public/_headers');
    expect(headers).toMatch(
      /^\/assets\/\*\n\s+Cache-Control: public, max-age=31536000, immutable$/m,
    );
    expect(headers.match(/immutable/g)).toHaveLength(1);
    expect(headers).toMatch(/^\/\*\n(\s+.+\n)*\s+X-Content-Type-Options: nosniff$/m);
  });
});
