import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import request from 'supertest';

import { createApp, deployPreviewPattern } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';

const SITE = 'https://loopbook.netlify.app';
const PREVIEW = 'https://deploy-preview-42--loopbook.netlify.app';

/** A CORS preflight, answered by the cors middleware before any route or database. */
const preflight = (app, origin) =>
  request(app)
    .options('/api/v1/auth/refresh')
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'POST');

const baseEnv = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/loopbook-test',
  JWT_ACCESS_SECRET: 'test-access-secret-0123456789-abcdefghijklmnop',
  JWT_REFRESH_SECRET: 'test-refresh-secret-0123456789-abcdefghijklmno',
  CLIENT_URL: SITE,
  CLOUDINARY_CLOUD_NAME: 'loopbook-test',
  CLOUDINARY_API_KEY: '000000000000000',
  CLOUDINARY_API_SECRET: 'not-a-real-secret',
};

describe('CORS', () => {
  it('allows the frontend with credentials and refuses other sites', async () => {
    const app = createApp({ clientUrl: SITE });
    const ok = await preflight(app, SITE).expect(204);
    assert.equal(ok.headers['access-control-allow-origin'], SITE);
    assert.equal(ok.headers['access-control-allow-credentials'], 'true');

    const other = await preflight(app, 'https://evil.example').expect(403);
    assert.equal(other.body.error.code, 'ORIGIN_NOT_ALLOWED');
    assert.equal(other.headers['access-control-allow-origin'], undefined);
  });

  it('refuses deploy previews unless they are switched on', async () => {
    await preflight(createApp({ clientUrl: SITE }), PREVIEW).expect(403);

    const app = createApp({ clientUrl: SITE, allowDeployPreviews: true });
    const ok = await preflight(app, PREVIEW).expect(204);
    assert.equal(ok.headers['access-control-allow-origin'], PREVIEW);
    assert.equal(ok.headers['access-control-allow-credentials'], 'true');
  });

  it("only matches this site's deploy previews", async () => {
    const app = createApp({ clientUrl: SITE, allowDeployPreviews: true });
    for (const origin of [
      'https://deploy-preview-42--someone-else.netlify.app',
      'https://deploy-preview-42--loopbook.netlify.app.evil.example',
      'http://deploy-preview-42--loopbook.netlify.app',
      'https://deploy-preview-x--loopbook.netlify.app',
      'https://my-branch--loopbook.netlify.app',
      'https://evil-loopbook.netlify.app',
    ]) {
      const res = await preflight(app, origin);
      assert.equal(res.status, 403, `${origin} should be refused`);
    }
  });
});

describe('deployPreviewPattern', () => {
  it('is null unless CLIENT_URL is an https Netlify site', () => {
    assert.equal(deployPreviewPattern(undefined), null);
    assert.equal(deployPreviewPattern('http://localhost:2500'), null);
    assert.equal(deployPreviewPattern('https://loopbook.example'), null);
    assert.equal(deployPreviewPattern('http://loopbook.netlify.app'), null);
    assert.ok(deployPreviewPattern(`${SITE}/`).test(PREVIEW));
  });
});

describe('ALLOW_DEPLOY_PREVIEWS', () => {
  it('defaults to off and accepts only true or false', () => {
    assert.equal(parseEnv(baseEnv).ALLOW_DEPLOY_PREVIEWS, false);
    assert.equal(
      parseEnv({ ...baseEnv, ALLOW_DEPLOY_PREVIEWS: 'true' }).ALLOW_DEPLOY_PREVIEWS,
      true,
    );
    assert.equal(
      parseEnv({ ...baseEnv, ALLOW_DEPLOY_PREVIEWS: 'false' }).ALLOW_DEPLOY_PREVIEWS,
      false,
    );
    assert.throws(
      () => parseEnv({ ...baseEnv, ALLOW_DEPLOY_PREVIEWS: 'yes' }),
      /ALLOW_DEPLOY_PREVIEWS must be true or false/,
    );
  });
});
