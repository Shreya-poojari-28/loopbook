import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import request from 'supertest';

import {
  clearDb,
  makeDesign,
  makeUser,
  resetRateLimits,
  startApp,
  stopApp,
} from './helpers/app.js';

const ID = 'dQw4w9WgXcQ';
const video = { youtubeId: ID, clip: { start: 120, end: 132 } };
const clip = { youtubeId: ID, start: 120, end: 132 };

let app;

before(async () => ({ app } = await startApp()));
after(stopApp);
beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
});

const page = async (slug) =>
  (await request(app).get(`/api/v1/designs/${slug}`).expect(200)).body.data;

describe('finished-item clip on the design page', () => {
  it('is public for library designs, and null without one', async () => {
    const withClip = await makeDesign({ video });
    const data = await page(withClip.slug);
    assert.deepEqual(data.clip, clip);
    assert.equal(data.video, undefined);

    const without = await makeDesign({ video: { youtubeId: ID } });
    assert.equal((await page(without.slug)).clip, null);
  });

  it('never shows an original’s video', async () => {
    const { user } = await makeUser('crocheter');
    const design = await makeDesign({ video, owner: user._id });
    const data = await page(design.slug);
    assert.equal(data.clip, null);
    assert.ok(!JSON.stringify(data).includes(ID));
  });

  it('survives an edit of the same video, not a change of video', async () => {
    const admin = await makeUser('admin');
    const design = await makeDesign({ video });
    const edit = (youtube) =>
      request(app)
        .patch(`/api/v1/designs/${design._id}`)
        .set('Authorization', admin.auth)
        .send({ video: { youtube, chapters: [] } })
        .expect(200);

    await edit(ID);
    assert.deepEqual((await page(design.slug)).clip, clip);
    await edit('aaaaaaaaaaa');
    assert.equal((await page(design.slug)).clip, null);
  });
});
