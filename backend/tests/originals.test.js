import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import request from 'supertest';

import { clearDb, makeShop, makeUser, resetRateLimits, startApp, stopApp } from './helpers/app.js';

let app;
let models;

before(async () => ({ app, models } = await startApp()));
after(stopApp);
beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
  categoryId = String((await category())._id);
});

async function category() {
  return (
    (await models.Category.findOne({ slug: 'test-cat' })) ??
    (await models.Category.create({ name: 'Test category', slug: 'test-cat' }))
  );
}

let categoryId;
const create = (who, body = {}) =>
  request(app)
    .post('/api/v1/designs/mine')
    .set('Authorization', who.auth)
    .send({
      title: 'Strawberry Frog',
      category: categoryId,
      difficulty: 'easy',
      price: 699,
      deliveryDays: 5,
      status: 'draft',
      ...body,
    });
const patch = (who, id, body) =>
  request(app).patch(`/api/v1/designs/mine/${id}`).set('Authorization', who.auth).send(body);

describe('original designs: pattern privacy', () => {
  it('keeps the pattern private by default, and the owner can share or hide it', async () => {
    const maker = await makeShop();
    const created = await create(maker).expect(201);
    assert.equal(created.body.data.patternPrivate, true);

    const id = created.body.data.id;
    const shared = await patch(maker, id, { patternPrivate: false }).expect(200);
    assert.equal(shared.body.data.patternPrivate, false);
    assert.equal(shared.body.data.review, 'none', 'not a content change');

    const list = await request(app)
      .get('/api/v1/designs/mine')
      .set('Authorization', maker.auth)
      .expect(200);
    assert.equal(list.body.data[0].patternPrivate, false);

    const open = await create(maker, { title: 'Open Frog', patternPrivate: false }).expect(201);
    assert.equal(open.body.data.patternPrivate, false);
  });

  it('refuses to make a library design’s pattern private', async () => {
    const maker = await makeShop();
    const { body } = await create(maker).expect(201);
    await models.Design.updateOne(
      { _id: body.data.id },
      { visibility: 'library', review: 'approved', patternPrivate: false },
    );
    const res = await patch(maker, body.data.id, { patternPrivate: true }).expect(400);
    assert.match(res.body.error.fields.patternPrivate, /library/);
  });

  it('checks the value', async () => {
    const maker = await makeShop();
    const res = await create(maker, { patternPrivate: 'yes' }).expect(400);
    assert.ok(res.body.error.fields.patternPrivate);
    const other = await makeUser('customer');
    await create(other).expect(403);
  });
});
