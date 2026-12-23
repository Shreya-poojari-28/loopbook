import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import request from 'supertest';

import { makeUser, startApp, stopApp } from './helpers/app.js';

let app;
let devApp;

before(async () => {
  ({ app } = await startApp());
  const { createApp } = await import('../src/app.js');
  devApp = createApp({ clientUrls: 'http://localhost:5173', docsIncludeHidden: true });
});
after(stopApp);

const specOf = async (target) =>
  (await request(target).get('/api/docs/openapi.json').expect(200)).body;
const operations = (spec) =>
  Object.entries(spec.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, op]) => ({ path, method, op })),
  );

describe('API docs', () => {
  it('serves Swagger UI at /api/docs', async () => {
    const res = await request(app).get('/api/docs/').expect(200);
    assert.match(res.text, /swagger-ui/i);
    assert.match(res.text, /Loopbook API docs/);
  });

  it('is a valid-looking OpenAPI 3.1 document', async () => {
    const spec = await specOf(app);
    assert.equal(spec.openapi, '3.1.0');
    assert.equal(spec.servers[0].url, '/api/v1');
    for (const { path, method, op } of operations(spec)) {
      assert.ok(op.summary, `${method} ${path} has a summary`);
      assert.ok(op.responses?.['500'], `${method} ${path} documents errors`);
      for (const param of path.match(/\{(\w+)\}/g) ?? []) {
        const name = param.slice(1, -1);
        assert.ok(
          op.parameters?.some((p) => p.in === 'path' && p.name === name),
          `${method} ${path} documents {${name}}`,
        );
      }
    }
  });

  it('generates request bodies from the validators', async () => {
    const spec = await specOf(app);
    const register =
      spec.paths['/auth/register'].post.requestBody.content['application/json'].schema;
    assert.deepEqual(register.properties.role.enum, ['customer', 'crocheter']);
    assert.ok(register.required.includes('email'));
    const gallery = spec.paths['/designs'].get.parameters.map((p) => p.name);
    assert.ok(gallery.includes('sort') && gallery.includes('page'));
  });

  it('leaves the hidden admin area out by default (production)', async () => {
    const paths = Object.keys((await specOf(app)).paths);
    assert.ok(
      !paths.some((p) => p.startsWith('/admin') || p === '/auth/admin/login'),
      paths.join(', '),
    );
    assert.doesNotMatch(JSON.stringify(await specOf(app)), /admin\/login|\/admin\//);
  });

  it('includes the admin area in development', async () => {
    const paths = Object.keys((await specOf(devApp)).paths);
    assert.ok(paths.includes('/admin/stats'));
    assert.ok(paths.includes('/auth/admin/login'));
  });

  it('documents only routes that exist', async () => {
    const admin = await makeUser('admin');
    const spec = await specOf(devApp);
    const fill = (path) =>
      path
        .replace('{id}', '0123456789abcdef01234567')
        .replace('{designId}', '0123456789abcdef01234567')
        .replace('{slug}', 'no-such-design')
        .replace('{handle}', 'no-such-shop')
        .replace('{code}', 'rq-1-abcdefgh');
    for (const { path, method } of operations(spec)) {
      const res = await request(devApp)
        [method](`/api/v1${fill(path)}`)
        .set('Authorization', admin.auth)
        .send({});
      const missing = res.status === 404 && /^No route for/.test(res.body?.error?.message ?? '');
      assert.ok(!missing, `${method.toUpperCase()} ${path} is documented but has no route`);
    }
  });

  it('lets "Try it out" call the API from the docs page (same origin), but not other sites', async () => {
    const own = await request(app)
      .post('/api/v1/auth/login')
      .set('Host', 'api.example.com')
      .set('Origin', 'http://api.example.com')
      .send({});
    assert.equal(own.status, 400);
    const other = await request(app)
      .post('/api/v1/auth/login')
      .set('Host', 'api.example.com')
      .set('Origin', 'https://evil.example')
      .send({});
    assert.equal(other.status, 403);
  });
});
