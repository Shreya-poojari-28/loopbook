import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import request from 'supertest';

import { clearDb, makeDesign, makeShop, startApp, stopApp } from './helpers/app.js';

let app;
let models;

before(async () => ({ app, models } = await startApp()));
after(stopApp);
beforeEach(clearDb);

const get = async (path, status = 200) =>
  (await request(app).get(`/api/v1${path}`).expect(status)).body;
const handles = (items) => items.map((s) => s.handle);
const offer = (shop, design, extra = {}) =>
  models.CrocheterProfile.updateOne(
    { _id: shop.shop._id },
    { $push: { offerings: { design: design._id, price: 500, deliveryDays: 7, ...extra } } },
  );
const hiddenPaths = ['whatsapp', 'paymentNote', 'user', 'offerings', '_id'];

describe('GET /shops', () => {
  it('lists shops with what a customer needs to choose, and nothing private', async () => {
    const shop = await makeShop({
      displayName: 'Meera’s Loops',
      city: 'Pune',
      bio: 'Small toys.',
      custom: { accepting: true, startingPrice: 800 },
    });
    await makeDesign({ shop: shop.shop, price: 650 });
    await makeDesign({ shop: shop.shop, price: 450 });

    const { data, meta } = await get('/shops');

    assert.equal(data.length, 1);
    const { covers, ...card } = data[0];
    assert.deepEqual(card, {
      handle: shop.handle,
      displayName: 'Meera’s Loops',
      city: 'Pune',
      bio: 'Small toys.',
      designCount: 2,
      startingPrice: 450,
      acceptsCustom: true,
    });
    assert.equal(covers.length, 2);
    assert.deepEqual(Object.keys(covers[0]), ['url', 'alt']);
    for (const key of hiddenPaths) assert.ok(!(key in data[0]), `${key} is private`);
    assert.deepEqual(meta, { page: 1, limit: 12, total: 1, pages: 1 });
  });

  it('leaves out shops that are not ready or not reachable', async () => {
    const design = await makeDesign();
    const draft = await makeDesign({ status: 'draft' });
    const ready = await makeShop();
    await offer(ready, design);
    const customOnly = await makeShop({ custom: { accepting: true, startingPrice: 300 } });
    const instagramOnly = await makeShop({ whatsapp: undefined, instagram: 'meera' });
    await offer(instagramOnly, design);

    await makeShop(); // empty
    await offer(await makeShop(), design, { active: false });
    await offer(await makeShop(), draft);
    await offer(await makeShop({ whatsapp: undefined }), design);
    const closed = await makeShop();
    await offer(closed, design);
    await models.User.updateOne({ _id: closed.user._id }, { role: 'customer' });

    const { data } = await get('/shops');

    assert.deepEqual(
      new Set(handles(data)),
      new Set([ready.handle, customOnly.handle, instagramOnly.handle]),
    );
    const custom = data.find((s) => s.handle === customOnly.handle);
    assert.equal(custom.designCount, 0);
    assert.equal(custom.startingPrice, 300);
  });

  it('counts a crocheter’s own private original, but not someone else’s', async () => {
    const maker = await makeShop();
    const other = await makeShop();
    const original = await makeDesign({ owner: maker.user._id, visibility: 'shop' });
    await offer(maker, original);
    await offer(other, original);

    assert.deepEqual(handles((await get('/shops')).data), [maker.handle]);
  });

  it('puts the biggest shops first and pages through them', async () => {
    const designs = [await makeDesign(), await makeDesign(), await makeDesign()];
    const shops = [];
    for (let i = 1; i <= 3; i += 1) {
      const shop = await makeShop();
      for (const design of designs.slice(0, i)) await offer(shop, design);
      shops.unshift(shop.handle);
    }

    const first = await get('/shops?limit=2');
    const second = await get('/shops?limit=2&page=2');

    assert.deepEqual(handles([...first.data, ...second.data]), shops);
    assert.deepEqual(first.meta, { page: 1, limit: 2, total: 3, pages: 2 });
    assert.deepEqual((await get('/shops?page=9')).data, []);
    await get('/shops?page=0', 400);
  });

  it('is empty when there are no shops', async () => {
    const { data, meta } = await get('/shops');
    assert.deepEqual(data, []);
    assert.equal(meta.total, 0);
  });
});

describe('the "listed" setting', () => {
  it('is on for shops from before the setting, and hides a shop everywhere but its link', async () => {
    const shop = await makeShop();
    const design = await makeDesign({ shop: shop.shop });
    await models.CrocheterProfile.collection.updateOne(
      { _id: shop.shop._id },
      { $unset: { listed: '' } },
    );
    const mine = () =>
      request(app).get('/api/v1/shops/me').set('Authorization', shop.auth).expect(200);
    assert.equal((await mine()).body.data.listed, true);
    assert.equal((await get('/shops')).data.length, 1);

    await request(app)
      .patch('/api/v1/shops/me')
      .set('Authorization', shop.auth)
      .send({ listed: false })
      .expect(200);

    assert.equal((await mine()).body.data.listed, false);
    assert.deepEqual((await get('/shops')).data, []);
    assert.deepEqual((await get(`/designs/${design.slug}/shops`)).data, []);
    assert.equal((await get(`/shops/${shop.handle}`)).data.designs.length, 1);
  });
});

describe('GET /designs/:slug/shops', () => {
  it('lists who makes a library design, cheapest first', async () => {
    const dear = await makeShop({ city: 'Pune' });
    const slow = await makeShop();
    const quick = await makeShop();
    const design = await makeDesign({ shop: dear.shop, price: 900, deliveryDays: 5 });
    await offer(slow, design, { price: 400, deliveryDays: 20 });
    await offer(quick, design, { price: 400, deliveryDays: 3 });
    await offer(await makeShop(), design, { active: false });
    await offer(await makeShop(), await makeDesign());

    const { data } = await get(`/designs/${design.slug}/shops`);

    assert.deepEqual(handles(data), [quick.handle, slow.handle, dear.handle]);
    assert.deepEqual(data[2], {
      handle: dear.handle,
      displayName: 'Test Shop',
      city: 'Pune',
      price: 900,
      deliveryDays: 5,
    });
    assert.equal(data[0].city, null);
  });

  it('is empty for originals kept to the maker’s shop, until they join the library', async () => {
    const maker = await makeShop();
    const design = await makeDesign({
      shop: maker.shop,
      owner: maker.user._id,
      visibility: 'library',
      review: 'pending',
    });
    assert.deepEqual((await get(`/designs/${design.slug}/shops`)).data, []);

    await models.Design.updateOne({ _id: design._id }, { review: 'approved' });
    assert.deepEqual(handles((await get(`/designs/${design.slug}/shops`)).data), [maker.handle]);
  });

  it('is 404 for a missing or unpublished design', async () => {
    const draft = await makeDesign({ status: 'draft' });
    await get('/designs/nope/shops', 404);
    await get(`/designs/${draft.slug}/shops`, 404);
  });
});
