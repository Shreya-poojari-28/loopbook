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
let models;

before(async () => ({ app, models } = await startApp()));
after(stopApp);
beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
});

const customer = { name: 'Asha', whatsapp: '+91 98765 43210' };

function sendRequest(handle, design, extra = {}) {
  return request(app)
    .post(`/api/v1/shops/${handle}/requests`)
    .send({ design: String(design._id), customer, options: { colour: 'Yellow' }, ...extra });
}

describe('design request flow', () => {
  it('goes from sent to finished, visible on tracking and in the inbox', async () => {
    const shop = await makeShop();
    const design = await makeDesign({ shop: shop.shop, price: 650, deliveryDays: 10 });

    // 1. The customer sends a request, no account needed.
    const sent = await sendRequest(shop.handle, design).expect(201);
    const { trackingCode, number } = sent.body.data;
    assert.equal(number, 1001, 'numbers start at 1001');
    assert.match(trackingCode, /^rq-1001-[a-z0-9]{8}$/i); // shown as RQ-…
    assert.equal(sent.body.data.price, 650);
    assert.match(sent.body.data.contact.whatsappUrl, /^https:\/\/wa\.me\/919876543210\?text=/);
    // Built from the first CLIENT_URL, the public site.
    assert.match(sent.body.data.trackingUrl, /^http:\/\/localhost:5173\/track\/RQ-1001-/i);

    // 2. It shows in the crocheter's inbox, with the customer's contact.
    const inbox = await request(app)
      .get('/api/v1/requests/inbox')
      .set('Authorization', shop.auth)
      .expect(200);
    assert.equal(inbox.body.meta.counts.new, 1);
    const item = inbox.body.data[0];
    assert.equal(item.number, 1001);
    assert.deepEqual(item.allowedNext.sort(), ['accepted', 'declined']);

    // 3. Payment details stay hidden until the crocheter accepts.
    const before = await request(app).get(`/api/v1/track/${trackingCode}`).expect(200);
    assert.ok(!before.body.data.paymentNote);
    assert.equal(before.headers['cache-control'], 'no-store');

    const status = (s, extra = {}) =>
      request(app)
        .patch(`/api/v1/requests/${item.id}/status`)
        .set('Authorization', shop.auth)
        .send({ status: s, ...extra });

    await status('shipped').expect(409); // can't skip steps
    await status('accepted').expect(200);
    const accepted = await request(app).get(`/api/v1/track/${trackingCode}`).expect(200);
    assert.equal(accepted.body.data.status, 'accepted');
    assert.equal(accepted.body.data.paymentNote, 'UPI: test@upi');
    assert.ok(accepted.body.data.expectedBy, 'expected date from accepted date + delivery days');

    // 4. Row-by-row progress while making it.
    await status('paid').expect(200);
    await status('in_progress').expect(200);
    const progress = await request(app)
      .patch(`/api/v1/requests/${item.id}/progress`)
      .set('Authorization', shop.auth)
      .send({ add: ['Body-R1'] })
      .expect(200);
    assert.deepEqual(progress.body.data.completedRows, ['Body-R1']);
    await request(app)
      .patch(`/api/v1/requests/${item.id}/progress`)
      .set('Authorization', shop.auth)
      .send({ add: ['Legs-R9'] })
      .expect(400);

    await status('shipped').expect(200);
    await status('finished').expect(200);
    const done = await request(app).get(`/api/v1/track/${trackingCode}`).expect(200);
    assert.equal(done.body.data.status, 'finished');
    assert.deepEqual(
      done.body.data.timeline.map((t) => t.status),
      ['sent', 'accepted', 'paid', 'in_progress', 'shipped', 'finished'],
    );
    await status('cancelled').expect(409); // finished is final

    assert.equal((await models.Design.findById(design._id)).stats.requests, 1);
  });

  it("keeps each crocheter's requests private", async () => {
    const shop = await makeShop();
    const other = await makeShop();
    const design = await makeDesign({ shop: shop.shop });
    await sendRequest(shop.handle, design).expect(201);
    const [req] = await models.Request.find().lean();

    const theirs = await request(app)
      .get('/api/v1/requests/inbox')
      .set('Authorization', other.auth)
      .expect(200);
    assert.equal(theirs.body.data.length, 0);
    await request(app)
      .get(`/api/v1/requests/${req._id}`)
      .set('Authorization', other.auth)
      .expect(404);
    await request(app)
      .patch(`/api/v1/requests/${req._id}/status`)
      .set('Authorization', other.auth)
      .send({ status: 'accepted' })
      .expect(404);
  });

  it('only accepts designs the shop offers, and needs a way to reach the customer', async () => {
    const shop = await makeShop();
    const offered = await makeDesign({ shop: shop.shop });
    const notOffered = await makeDesign();
    const draft = await makeDesign({ shop: shop.shop, status: 'draft' });

    await sendRequest(shop.handle, notOffered).expect(400);
    await sendRequest(shop.handle, draft).expect(400);
    await sendRequest('no-such-shop', offered).expect(404);
    const noContact = await sendRequest(shop.handle, offered, {
      customer: { name: 'Asha' },
    }).expect(400);
    assert.ok(noContact.body.error.fields['customer.whatsapp']);
  });

  it('treats a quick resend as the same request', async () => {
    const shop = await makeShop();
    const design = await makeDesign({ shop: shop.shop });
    const first = await sendRequest(shop.handle, design).expect(201);
    const again = await sendRequest(shop.handle, design);
    assert.equal(again.body.data.trackingCode, first.body.data.trackingCode);
    assert.equal(await models.Request.countDocuments(), 1);
  });

  it('rate-limits the public form to 10 an hour', async () => {
    const shop = await makeShop();
    const design = await makeDesign({ shop: shop.shop });
    const statuses = [];
    for (let i = 0; i < 11; i += 1) {
      const res = await sendRequest(shop.handle, design, {
        customer: { ...customer, name: `Asha ${i}` },
      });
      statuses.push(res.status);
    }
    assert.equal(statuses[10], 429);
    assert.ok(statuses.slice(0, 10).every((s) => s === 201 || s === 200));
  });

  it('hides unknown and malformed tracking codes the same way', async () => {
    await request(app).get('/api/v1/track/rq-1001-abcdefgh').expect(404);
    await request(app).get('/api/v1/track/<script>').expect(404);
  });

  it('a hidden design can no longer be requested, but existing orders keep working', async () => {
    const shop = await makeShop();
    const admin = await makeUser('admin');
    const design = await makeDesign({ shop: shop.shop });
    const sent = await sendRequest(shop.handle, design).expect(201);

    await request(app)
      .patch(`/api/v1/admin/designs/${design._id}/hide`)
      .set('Authorization', admin.auth)
      .send({ hidden: true, reason: 'Photos were copied from elsewhere' })
      .expect(200);

    await sendRequest(shop.handle, design, { customer: { ...customer, name: 'Ravi' } }).expect(400);
    await request(app).get(`/api/v1/track/${sent.body.data.trackingCode}`).expect(200);
  });
});
