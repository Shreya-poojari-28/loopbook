import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import request from 'supertest';

import { clearDb, makeShop, resetRateLimits, startApp, stopApp } from './helpers/app.js';

let app;
let models;
let categoryId;

before(async () => ({ app, models } = await startApp()));
after(stopApp);
beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
  const category = await models.Category.create({ name: 'Test category', slug: 'test-cat' });
  categoryId = String(category._id);
});

/** A custom request moved to `upTo` by the shop, with an agreed price and date. */
async function customOrder(shop, upTo = 'finished') {
  await request(app)
    .post(`/api/v1/shops/${shop.handle}/custom-requests`)
    .send({
      name: 'Asha',
      whatsapp: '+919876543210',
      description: 'A small bear in my dog’s colours, brown with a white chest.',
    })
    .expect(201);
  // The customer's answer has no request id (only the tracking code).
  const id = String((await models.Request.findOne().lean())._id);
  const steps = ['accepted', 'paid', 'in_progress', 'shipped', 'finished'];
  const inTenDays = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
  for (const status of steps.slice(0, steps.indexOf(upTo) + 1)) {
    await request(app)
      .patch(`/api/v1/requests/${id}/status`)
      .set('Authorization', shop.auth)
      .send(status === 'accepted' ? { status, price: 1200, agreedDate: inTenDays } : { status })
      .expect((res) => assert.equal(res.status, 200, `${status}: ${JSON.stringify(res.body)}`));
  }
  return id;
}

describe('turn a custom order into a design', () => {
  it('makes one draft per finished order and shows it in the inbox', async () => {
    const shop = await makeShop({ custom: { accepting: true, startingPrice: 500 } });
    const id = await customOrder(shop);
    const inbox = () =>
      request(app)
        .get('/api/v1/requests/inbox?status=done')
        .set('Authorization', shop.auth)
        .expect(200);

    assert.equal((await inbox()).body.data[0].madeDesign, null);

    const made = await request(app)
      .post(`/api/v1/requests/${id}/to-design`)
      .set('Authorization', shop.auth)
      .send({ title: 'Brown Bear', category: categoryId })
      .expect(201);
    assert.equal(made.body.data.status, 'draft');
    assert.equal(made.body.data.price, 1200);
    assert.equal(made.body.data.fromRequest, id);

    const madeDesign = { id: made.body.data.id, title: 'Brown Bear', status: 'draft' };
    assert.deepEqual((await inbox()).body.data[0].madeDesign, madeDesign);
    const one = await request(app)
      .get(`/api/v1/requests/${id}`)
      .set('Authorization', shop.auth)
      .expect(200);
    assert.deepEqual(one.body.data.madeDesign, madeDesign);

    const again = await request(app)
      .post(`/api/v1/requests/${id}/to-design`)
      .set('Authorization', shop.auth)
      .send({ title: 'Brown Bear 2', category: categoryId })
      .expect(409);
    assert.equal(again.body.error.code, 'ALREADY_A_DESIGN');
  });

  it('refuses an order that isn’t delivered yet', async () => {
    const shop = await makeShop({ custom: { accepting: true, startingPrice: 500 } });
    const id = await customOrder(shop, 'shipped');
    const res = await request(app)
      .post(`/api/v1/requests/${id}/to-design`)
      .set('Authorization', shop.auth)
      .send({ title: 'Brown Bear', category: categoryId })
      .expect(409);
    assert.equal(res.body.error.code, 'NOT_FINISHED');
  });
});
