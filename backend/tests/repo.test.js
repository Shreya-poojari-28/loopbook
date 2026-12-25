import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/*
 * The repo-level setup (BE-33): GitHub Actions in .github/workflows/ci.yml and the Render
 * Blueprint in render.yaml. Checked here so an edit that drops a step fails CI itself.
 */
const read = (path) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

/** The steps of one job: the text from `  <job>:` up to the next job (or the end). */
const job = (yml, name) => {
  const start = yml.indexOf(`\n  ${name}:\n`);
  assert.notEqual(start, -1, `job ${name} exists`);
  const next = yml.slice(start + 1).search(/\n {2}[a-z0-9-]+:\n/);
  return next === -1 ? yml.slice(start) : yml.slice(start, start + 1 + next);
};
const runs = (text) => [...text.matchAll(/^\s+(?:- )?run: (.+)$/gm)].map((m) => m[1]);

describe('CI workflow', () => {
  const ci = read('.github/workflows/ci.yml');

  it('runs on every pull request and every push to main', () => {
    assert.match(ci, /^on:\n {2}pull_request:\n {2}push:\n {4}branches: \[main\]$/m);
  });

  it('only reads the repo (no write permissions)', () => {
    assert.match(ci, /^permissions:\n {2}contents: read$/m);
  });

  for (const [name, dir, extra] of [
    ['backend', 'backend', []],
    ['frontend', 'frontend', ['npm run build']],
  ]) {
    it(`lints, checks formatting and tests the ${name} with Node 24`, () => {
      const steps = job(ci, name);
      assert.match(steps, new RegExp(`working-directory: ${dir}\\n`));
      assert.match(steps, /node-version: 24\n/);
      assert.deepEqual(runs(steps), [
        'npm ci',
        'npm run lint',
        'npm run format:check',
        'npm test',
        ...extra,
      ]);
      // Every step always runs: no step can be switched off by a condition.
      assert.doesNotMatch(steps, /^\s+if: /m);
    });
  }

  it('runs the main flows in a browser, in at most 5 minutes', () => {
    const steps = job(ci, 'e2e');
    assert.match(steps, /timeout-minutes: 5\n/);
    assert.deepEqual(runs(steps), ['npm ci', 'npm run test:e2e:main -- --global-timeout=180000']);
    // Only keeping the report depends on a condition.
    assert.deepEqual(
      [...steps.matchAll(/^\s+if: (.+)$/gm)].map((m) => m[1]),
      ['failure()'],
    );
  });
});

describe('Nightly workflow', () => {
  const nightly = read('.github/workflows/e2e-nightly.yml');

  it('runs every browser test at midnight in India, and by hand', () => {
    assert.match(nightly, /- cron: ['"]30 18 \* \* \*['"]/); // 18:30 UTC
    assert.match(nightly, /^ {2}workflow_dispatch:/m);
    assert.deepEqual(runs(job(nightly, 'e2e')), ['npm ci', 'npm run test:e2e']);
  });

  it('only reads the repo (no write permissions)', () => {
    assert.match(nightly, /^permissions:\n {2}contents: read$/m);
  });
});

describe('Render Blueprint', () => {
  const render = read('render.yaml');

  it('deploys a commit only after its CI checks pass', () => {
    assert.match(render, /^ {4}autoDeployTrigger: checksPass$/m);
  });

  it('builds the backend folder and checks the health endpoint', () => {
    assert.match(render, /^ {4}rootDir: backend$/m);
    assert.match(render, /^ {4}healthCheckPath: \/api\/v1\/health$/m);
  });

  it('keeps secrets out of git', () => {
    for (const key of ['MONGODB_URI', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) {
      assert.match(render, new RegExp(`- key: ${key}\\n {8}sync: false\\n`), key);
    }
    for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
      assert.match(render, new RegExp(`- key: ${key}\\n {8}generateValue: true\\n`), key);
    }
  });
});
