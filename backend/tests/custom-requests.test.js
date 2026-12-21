import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import request from 'supertest';

import { clearDb, makeShop, resetRateLimits, startApp, stopApp } from './helpers/app.js';

let app;
let models;

before(async () => ({ app, models } = await startApp()));
after(stopApp);
beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
});

// Smallest valid PNG; the API checks the file's real bytes, not its name or type header.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const MB = 1024 * 1024;

const openShop = () => makeShop({ custom: { accepting: true, startingPrice: 500 } });

/** A multipart custom request with the given photos ([buffer, filename, contentType]). */
function sendCustom(handle, photos = [], fields = {}) {
  const req = request(app).post(`/api/v1/shops/${handle}/custom-requests`);
  const all = {
    name: 'Asha',
    whatsapp: '+919876543210',
    description: 'A small bear in my dog’s colours, brown with a white chest.',
    ...fields,
  };
  for (const [key, value] of Object.entries(all)) req.field(key, value);
  for (const [buffer, filename, contentType] of photos) {
    req.attach('photos', buffer, { filename, contentType });
  }
  return req;
}

describe('custom request upload limits', () => {
  it('accepts a request with no photos (JSON)', async () => {
    const shop = await openShop();
    const res = await request(app)
      .post(`/api/v1/shops/${shop.handle}/custom-requests`)
      .send({
        name: 'Asha',
        whatsapp: '+919876543210',
        description: 'A bear like the one in my photo, but blue.',
      })
      .expect(201);
    assert.equal(res.body.data.type, 'custom');
    assert.equal(res.body.data.status, 'sent');
  });

  it('refuses more than 3 photos', async () => {
    const shop = await openShop();
    const four = Array.from({ length: 4 }, (_, i) => [PNG, `ref${i}.png`, 'image/png']);
    const res = await sendCustom(shop.handle, four).expect(400);
    assert.equal(res.body.success, false);
    assert.equal(await models.Request.countDocuments(), 0);
  });

  it('refuses a photo over 5 MB with 413', async () => {
    const shop = await openShop();
    const big = Buffer.concat([PNG, Buffer.alloc(5 * MB)]);
    const res = await sendCustom(shop.handle, [[big, 'big.png', 'image/png']]).expect(413);
    assert.equal(res.body.error.code, 'PAYLOAD_TOO_LARGE');
  });

  it('checks the file contents, not its name or declared type', async () => {
    const shop = await openShop();
    const fake = Buffer.from('<html>this is not an image</html>');
    const res = await sendCustom(shop.handle, [[fake, 'cute.jpg', 'image/jpeg']]).expect(400);
    assert.ok(Object.keys(res.body.error.fields ?? {}).some((k) => k.startsWith('photos')));
  });

  it('refuses GIFs and other formats', async () => {
    const shop = await openShop();
    const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    await sendCustom(shop.handle, [[gif, 'a.gif', 'image/gif']]).expect(400);
  });

  it('refuses photos sent under another field name', async () => {
    const shop = await openShop();
    const res = await request(app)
      .post(`/api/v1/shops/${shop.handle}/custom-requests`)
      .field('name', 'Asha')
      .field('whatsapp', '+919876543210')
      .field('description', 'A small bear, please, in brown.')
      .attach('avatar', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(400);
    assert.equal(res.body.success, false);
  });

  it('validates the text fields, with blank fields treated as missing', async () => {
    const shop = await openShop();
    const res = await sendCustom(shop.handle, [], {
      whatsapp: '',
      description: 'short',
      budgetMin: '900',
      budgetMax: '500',
    }).expect(400);
    const fields = Object.keys(res.body.error.fields);
    assert.ok(fields.includes('whatsapp'));
    assert.ok(fields.includes('description'));
    assert.ok(fields.includes('budgetMax'));
  });

  it("refuses shops that don't take custom orders, before uploading anything", async () => {
    const shop = await makeShop();
    const res = await sendCustom(shop.handle, [[PNG, 'a.png', 'image/png']]).expect(409);
    assert.equal(res.body.error.code, 'CUSTOM_CLOSED');
  });

  it('accepting a custom request needs the agreed price and date', async () => {
    const shop = await openShop();
    await request(app)
      .post(`/api/v1/shops/${shop.handle}/custom-requests`)
      .send({
        name: 'Asha',
        whatsapp: '+919876543210',
        description: 'A bear like the one in my photo, but blue.',
      })
      .expect(201);
    const [req] = await models.Request.find().lean();
    const accept = (body) =>
      request(app)
        .patch(`/api/v1/requests/${req._id}/status`)
        .set('Authorization', shop.auth)
        .send({ status: 'accepted', ...body });

    const missing = await accept({}).expect(400);
    assert.ok(missing.body.error.fields.price);
    const nextWeek = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
    const ok = await accept({ price: 1200, agreedDate: nextWeek }).expect(200);
    assert.equal(ok.body.data.status, 'accepted');
  });
});
