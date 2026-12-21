import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import request from 'supertest';

import {
  clearDb,
  makeDesign,
  makeShop,
  makeUser,
  resetRateLimits,
  startApp,
  stopApp,
} from './helpers/app.js';

let app;

before(async () => ({ app } = await startApp()));
after(stopApp);
beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
});

const as = (method, path, auth) => {
  const req = request(app)[method](path);
  return auth ? req.set('Authorization', auth) : req;
};

describe('role guards', () => {
  const crocheterRoutes = [
    ['get', '/api/v1/shops/me'],
    ['get', '/api/v1/requests/inbox'],
    ['get', '/api/v1/designs/mine'],
  ];

  it('crocheter routes: 401 signed out, 403 for customers and admins, open to crocheters', async () => {
    const customer = await makeUser('customer');
    const admin = await makeUser('admin');
    const crocheter = await makeUser('crocheter');
    for (const [method, path] of crocheterRoutes) {
      assert.equal((await as(method, path)).status, 401, `${path} signed out`);
      assert.equal((await as(method, path, customer.auth)).status, 403, `${path} customer`);
      assert.equal((await as(method, path, admin.auth)).status, 403, `${path} admin`);
      assert.equal((await as(method, path, crocheter.auth)).status, 200, `${path} crocheter`);
    }
  });

  it('library design editing is admin only', async () => {
    const crocheter = await makeUser('crocheter');
    const admin = await makeUser('admin');
    await as('post', '/api/v1/designs').send({}).expect(401);
    await as('post', '/api/v1/designs', crocheter.auth).send({}).expect(403);
    // An admin gets through the guard to validation.
    const res = await as('post', '/api/v1/designs', admin.auth).send({}).expect(400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('categories: anyone can read, only admins can change', async () => {
    const crocheter = await makeUser('crocheter');
    const admin = await makeUser('admin');
    await as('get', '/api/v1/categories').expect(200);
    await as('post', '/api/v1/categories', crocheter.auth).send({ name: 'Bags' }).expect(403);
    const res = await as('post', '/api/v1/categories', admin.auth)
      .send({ name: 'Bags' })
      .expect(201);
    assert.equal(res.body.data.slug, 'bags');
  });

  it('upload signatures are for admins and crocheters only', async () => {
    const customer = await makeUser('customer');
    await as('post', '/api/v1/uploads/signature').expect(401);
    await as('post', '/api/v1/uploads/signature', customer.auth).expect(403);
  });
});

describe('hidden admin area', () => {
  const adminRoutes = [
    ['get', '/api/v1/admin/stats'],
    ['get', '/api/v1/admin/users'],
    ['get', '/api/v1/admin/reviews'],
    ['get', '/api/v1/admin/actions'],
    ['get', '/api/v1/admin/designs/000000000000000000000000'],
    ['get', '/api/v1/admin/does-not-exist'],
  ];

  it('looks like it does not exist to everyone but admins', async () => {
    const customer = await makeUser('customer');
    const crocheter = await makeUser('crocheter');
    for (const [method, path] of adminRoutes) {
      for (const auth of [undefined, customer.auth, crocheter.auth]) {
        const res = await as(method, path, auth);
        assert.equal(res.status, 404, `${path} as ${auth ? 'non-admin' : 'signed out'}`);
        assert.equal(res.body.error.code, 'NOT_FOUND');
      }
    }
  });

  it('is open to admins', async () => {
    const admin = await makeUser('admin');
    for (const [method, path] of adminRoutes.slice(0, 4)) {
      assert.equal((await as(method, path, admin.auth)).status, 200, path);
    }
  });

  it('gives admins a design with its video and pattern, drafts included', async () => {
    const admin = await makeUser('admin');
    const design = await makeDesign({
      status: 'draft',
      video: { youtubeId: 'dQw4w9WgXcQ', chapters: [{ seconds: 134, label: 'Head' }] },
    });
    const res = await as('get', `/api/v1/admin/designs/${design._id}`, admin.auth).expect(200);
    const data = res.body.data;
    assert.equal(data.id, String(design._id));
    assert.equal(data.status, 'draft');
    assert.equal(data.video.youtubeId, 'dQw4w9WgXcQ');
    assert.deepEqual(data.video.chapters, [{ seconds: 134, label: 'Head' }]);
    assert.equal(data.pattern.sections[0].title, 'Body');
    await as('get', '/api/v1/admin/designs/000000000000000000000000', admin.auth).expect(404);
  });

  it('admins can change a customer into a crocheter, never into an admin', async () => {
    const admin = await makeUser('admin');
    const { user } = await makeUser('customer');
    await as('patch', `/api/v1/admin/users/${user._id}/role`, admin.auth)
      .send({ role: 'admin' })
      .expect(400);
    const res = await as('patch', `/api/v1/admin/users/${user._id}/role`, admin.auth)
      .send({ role: 'crocheter' })
      .expect(200);
    assert.equal(res.body.data.role, 'crocheter');
    await as('patch', `/api/v1/admin/users/${admin.user._id}/role`, admin.auth)
      .send({ role: 'customer' })
      .expect(403);
  });
});

describe('private patterns', () => {
  it("only the owner and admins can open an original's make kit", async () => {
    const owner = await makeShop();
    const other = await makeUser('crocheter');
    const admin = await makeUser('admin');
    const design = await makeDesign({
      owner: owner.user._id,
      visibility: 'shop',
      patternPrivate: true,
    });
    const kit = `/api/v1/designs/${design.slug}/kit`;
    assert.equal((await as('get', kit)).body.error.code, 'PATTERN_PRIVATE');
    await as('get', kit, other.auth).expect(403);
    await as('get', kit, owner.auth).expect(200);
    await as('get', kit, admin.auth).expect(200);
  });
});
