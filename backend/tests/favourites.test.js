import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import mongoose from 'mongoose';
import request from 'supertest';

import {
  clearDb,
  makeDesign,
  makeUser,
  resetRateLimits,
  startApp,
  stopApp,
} from './helpers/app.js';

let app;
let models;

before(async () => ({ app, models } = await startApp()));
after(stopApp);
beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
});

const save = (who, design) =>
  request(app).post(`/api/v1/users/me/favourites/${design._id}`).set('Authorization', who.auth);
const unsave = (who, design) =>
  request(app).delete(`/api/v1/users/me/favourites/${design._id}`).set('Authorization', who.auth);
const list = (who, query = '') =>
  request(app).get(`/api/v1/users/me/favourites${query}`).set('Authorization', who.auth);
const countOf = async (design) =>
  (await models.Design.findById(design._id).lean()).stats.favourites;

describe('favourites', () => {
  it('saves and removes a design, keeping the count right when repeated', async () => {
    const asha = await makeUser('customer');
    const design = await makeDesign();

    const saved = await save(asha, design).expect(200);
    assert.deepEqual(saved.body.data, { designId: String(design._id), saved: true, favourites: 1 });
    await save(asha, design).expect(200); // a double click changes nothing
    assert.equal(await countOf(design), 1);

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', asha.auth)
      .expect(200);
    assert.deepEqual(me.body.data.user.favourites, [String(design._id)]);

    const removed = await unsave(asha, design).expect(200);
    assert.deepEqual(removed.body.data, {
      designId: String(design._id),
      saved: false,
      favourites: 0,
    });
    await unsave(asha, design).expect(200); // removing again changes nothing
    assert.equal(await countOf(design), 0, 'never goes below zero');
  });

  it('counts each person once', async () => {
    const design = await makeDesign();
    const [a, b, c] = await Promise.all([
      makeUser('customer'),
      makeUser('crocheter'),
      makeUser('admin'),
    ]);
    for (const who of [a, b, c]) await save(who, design).expect(200);
    assert.equal(await countOf(design), 3);
  });

  it('lists saved designs as cards, newest saved first, without drafts or hidden ones', async () => {
    const asha = await makeUser('customer');
    const first = await makeDesign();
    const second = await makeDesign();
    const later = await makeDesign();
    for (const d of [first, second, later]) await save(asha, d).expect(200);

    // Taken down after it was saved: drops out of the list but stays saved.
    await models.Design.updateOne({ _id: second._id }, { status: 'draft' });

    const res = await list(asha).expect(200);
    assert.deepEqual(
      res.body.data.map((card) => card.slug),
      [later.slug, first.slug],
    );
    assert.equal(res.body.meta.total, 2);
    const card = res.body.data[0];
    assert.equal(card.title, later.title);
    assert.equal(card.cover.publicId, 'loopbook/test/a');
    assert.equal(card.category.slug, 'test-cat');
    assert.equal(card.original, null);

    // Published again: back in the list.
    await models.Design.updateOne({ _id: second._id }, { status: 'published' });
    assert.equal((await list(asha).expect(200)).body.meta.total, 3);
  });

  it('pages the list', async () => {
    const asha = await makeUser('customer');
    const designs = [];
    for (let i = 0; i < 3; i += 1) designs.push(await makeDesign());
    for (const d of designs) await save(asha, d).expect(200);

    const page2 = await list(asha, '?limit=2&page=2').expect(200);
    assert.deepEqual(
      page2.body.data.map((c) => c.slug),
      [designs[0].slug],
    );
    assert.deepEqual(page2.body.meta, { page: 2, limit: 2, total: 3, pages: 2 });
    await list(asha, '?limit=500').expect(400);
  });

  it('only saves published designs, and still removes hidden ones', async () => {
    const asha = await makeUser('customer');
    const draft = await makeDesign({ status: 'draft' });
    const res = await save(asha, draft).expect(404);
    assert.equal(res.body.error.code, 'NOT_FOUND');

    const design = await makeDesign();
    await save(asha, design).expect(200);
    await models.Design.updateOne({ _id: design._id }, { status: 'draft' });
    await unsave(asha, design).expect(200);
    assert.equal(await countOf(design), 0);

    const missing = { _id: '0123456789abcdef01234567' };
    await save(asha, missing).expect(404);
    await request(app)
      .post('/api/v1/users/me/favourites/not-an-id')
      .set('Authorization', asha.auth)
      .expect(400);
  });

  it('stops at the limit with a clear message', async () => {
    const { MAX_FAVOURITES } = await import('../src/services/favourite.service.js');
    const design = await makeDesign();
    const filler = Array.from({ length: MAX_FAVOURITES }, () => new mongoose.Types.ObjectId());
    const asha = await makeUser('customer', { favourites: filler });

    const res = await save(asha, design).expect(409);
    assert.equal(res.body.error.code, 'FAVOURITES_FULL');
    assert.equal(await countOf(design), 0);
  });

  it('needs a signed-in user', async () => {
    const design = await makeDesign();
    await request(app).post(`/api/v1/users/me/favourites/${design._id}`).expect(401);
    await request(app).delete(`/api/v1/users/me/favourites/${design._id}`).expect(401);
    await request(app).get('/api/v1/users/me/favourites').expect(401);
  });

  it('drops a deleted design from everyone\u2019s favourites', async () => {
    const admin = await makeUser('admin');
    const asha = await makeUser('customer');
    // An image outside loopbook/ is never sent to Cloudinary, so deleting makes no network call.
    const design = await makeDesign({
      images: [{ url: 'https://example.com/a.png', publicId: 'not-ours/a', alt: 'a' }],
    });
    await save(asha, design).expect(200);

    await request(app)
      .delete(`/api/v1/designs/${design._id}`)
      .set('Authorization', admin.auth)
      .expect(204);
    const user = await models.User.findById(asha.user._id).lean();
    assert.deepEqual(user.favourites, []);
    assert.equal((await list(asha).expect(200)).body.meta.total, 0);
  });
});
