import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import { decodeJwt, SignJWT } from 'jose';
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
let models;

before(async () => ({ app, models } = await startApp()));
after(stopApp);
beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
});

const contact = { name: 'Asha', whatsapp: '+91 98765 43210' };
const post = (path, auth) => {
  const req = request(app).post(`/api/v1${path}`);
  return auth ? req.set('Authorization', auth) : req;
};
const send = (shop, design, auth) =>
  post(`/shops/${shop.handle}/requests`, auth).send({
    design: String(design._id),
    customer: contact,
  });
const sendCustom = (shop, auth, description = 'A small green dragon, please') =>
  post(`/shops/${shop.handle}/custom-requests`, auth).send({ ...contact, description });
const mine = (who, query = '') =>
  request(app).get(`/api/v1/requests/mine${query}`).set('Authorization', who.auth);

describe('my requests', () => {
  it('lists a customer’s design and custom requests, newest first', async () => {
    const shop = await makeShop({ custom: { accepting: true } });
    const design = await makeDesign({ shop: shop.shop, price: 650 });
    const asha = await makeUser('customer');

    const first = await send(shop, design, asha.auth).expect(201);
    const second = await sendCustom(shop, asha.auth).expect(201);

    const res = await mine(asha).expect(200);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.deepEqual(res.body.meta, { page: 1, limit: 20, total: 2, pages: 1 });
    const [custom, bought] = res.body.data;

    assert.equal(custom.type, 'custom');
    assert.equal(custom.trackingCode, second.body.data.trackingCode);
    assert.equal(custom.description, 'A small green dragon, please');
    assert.equal(custom.design, null);

    assert.equal(bought.trackingCode, first.body.data.trackingCode);
    assert.equal(bought.trackingPath, `/track/${bought.trackingCode}`);
    assert.equal(bought.status, 'sent');
    assert.equal(bought.price, 650);
    assert.equal(bought.design.title, design.title);
    assert.equal(bought.design.slug, design.slug);
    assert.equal(bought.design.cover.publicId, 'loopbook/test/a');
    assert.deepEqual(bought.shop, { handle: shop.handle, displayName: 'Test Shop' });

    // The crocheter's changes show up.
    await request(app)
      .patch(`/api/v1/requests/${bought.id}/status`)
      .set('Authorization', shop.auth)
      .send({ status: 'accepted' })
      .expect(200);
    const after = (await mine(asha).expect(200)).body.data[1];
    assert.equal(after.status, 'accepted');
    assert.ok(after.expectedBy);
  });

  it('shows people only their own requests', async () => {
    const shop = await makeShop();
    const design = await makeDesign({ shop: shop.shop });
    const asha = await makeUser('customer');
    const ravi = await makeUser('customer');
    await send(shop, design, asha.auth).expect(201);
    await send(shop, design).expect(201); // a guest with the same phone number

    assert.equal((await mine(asha).expect(200)).body.meta.total, 1);
    assert.deepEqual((await mine(ravi).expect(200)).body.data, []);
    // Requests that came in to the shop aren't the crocheter's own.
    assert.deepEqual((await mine(shop).expect(200)).body.data, []);
    await request(app).get('/api/v1/requests/mine').expect(401);
  });

  it('still takes requests from guests, who follow them by code', async () => {
    const shop = await makeShop({ custom: { accepting: true } });
    const design = await makeDesign({ shop: shop.shop });
    const sent = await send(shop, design).expect(201);
    await sendCustom(shop).expect(201);
    await send(shop, design, 'Bearer not-a-token').expect(200); // same as the first guest one

    assert.equal(await models.Request.countDocuments({ customerUser: null }), 2);
    await request(app).get(`/api/v1/track/${sent.body.data.trackingCode}`).expect(200);
  });

  it('doesn’t link requests that crocheters or admins fill in', async () => {
    const shop = await makeShop();
    const design = await makeDesign({ shop: shop.shop });
    await send(shop, design, shop.auth).expect(201);
    assert.equal((await models.Request.findOne().lean()).customerUser, null);
  });

  it('keeps the list when a customer becomes a crocheter', async () => {
    const shop = await makeShop();
    const design = await makeDesign({ shop: shop.shop });
    const asha = await makeUser('customer');
    await send(shop, design, asha.auth).expect(201);
    await models.User.updateOne({ _id: asha.user._id }, { role: 'crocheter' });
    assert.equal((await mine(asha).expect(200)).body.meta.total, 1);
  });

  it('treats a double click as one request, but not another person’s', async () => {
    const shop = await makeShop({ custom: { accepting: true } });
    const design = await makeDesign({ shop: shop.shop });
    const asha = await makeUser('customer');
    const ravi = await makeUser('customer');

    const first = await send(shop, design, asha.auth).expect(201);
    const again = await send(shop, design, asha.auth).expect(200);
    assert.equal(again.body.data.trackingCode, first.body.data.trackingCode);
    // Same shared phone number, different account: their own request.
    const other = await send(shop, design, ravi.auth).expect(201);
    assert.notEqual(other.body.data.trackingCode, first.body.data.trackingCode);

    await sendCustom(shop, asha.auth).expect(201);
    await sendCustom(shop, asha.auth).expect(200);
    await sendCustom(shop, ravi.auth).expect(201);
    assert.equal((await mine(asha).expect(200)).body.meta.total, 2);
    assert.equal((await mine(ravi).expect(200)).body.meta.total, 2);
  });

  it('asks for a fresh token instead of sending as a guest, without using up the limit', async () => {
    const shop = await makeShop();
    const design = await makeDesign({ shop: shop.shop });
    const asha = await makeUser('customer');
    const expired = await new SignJWT(decodeJwt(asha.token))
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(process.env.JWT_ACCESS_SECRET));

    for (let i = 0; i < 11; i += 1) {
      const res = await send(shop, design, `Bearer ${expired}`).expect(401);
      assert.equal(res.body.error.code, 'TOKEN_EXPIRED');
    }
    // The same with photos: a clean answer, so the frontend can refresh and send them again.
    const photos = await post(`/shops/${shop.handle}/custom-requests`, `Bearer ${expired}`)
      .field('name', 'Asha')
      .attach('photos', Buffer.alloc(2_000_000), 'a.png')
      .expect(401);
    assert.equal(photos.body.error.code, 'TOKEN_EXPIRED');
    assert.equal(await models.Request.countDocuments(), 0);
    await send(shop, design, asha.auth).expect(201);
  });

  it('pages the list', async () => {
    const shop = await makeShop({ custom: { accepting: true } });
    const asha = await makeUser('customer');
    for (const n of [1, 2, 3]) {
      await sendCustom(shop, asha.auth, `Dragon number ${n}`).expect(201);
    }
    const res = await mine(asha, '?limit=2&page=2').expect(200);
    assert.deepEqual(
      res.body.data.map((r) => r.description),
      ['Dragon number 1'],
    );
    assert.deepEqual(res.body.meta, { page: 2, limit: 2, total: 3, pages: 2 });
    await mine(asha, '?limit=500').expect(400);
  });
});
