import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';

import { clearDb, makeDesign, makeUser, startApp, stopApp } from './helpers/app.js';

const NOW = new Date('2026-12-24T12:00:00Z');
const OLD = '2026-12-23T11:59:00Z';
const RECENT = '2026-12-23T12:01:00Z';

let api;
let cleanupUnsavedUploads;
let listCalls;
let deleteCalls;
let pages;

const photo = (id, createdAt = OLD) => ({ public_id: id, created_at: createdAt });
const image = (publicId) => ({
  url: `https://res.cloudinary.com/x/image/upload/v1/${publicId}.png`,
  publicId,
  alt: 'a',
});
const run = (options) => cleanupUnsavedUploads({ now: NOW, ...options });

before(async () => {
  await startApp();
  const { getCloudinary } = await import('../src/config/cloudinary.js');
  api = getCloudinary().api;
  ({ cleanupUnsavedUploads } = await import('../src/jobs/cleanupUploads.js'));
});
after(stopApp);

beforeEach(async () => {
  await clearDb();
  listCalls = [];
  deleteCalls = [];
  pages = [[]];
  mock.method(api, 'resources', async (options) => {
    listCalls.push(options);
    const i = Number(options.next_cursor ?? 0);
    return { resources: pages[i], ...(pages[i + 1] ? { next_cursor: String(i + 1) } : {}) };
  });
  mock.method(api, 'delete_resources', async (ids) => {
    deleteCalls.push(ids);
    return { deleted: Object.fromEntries(ids.map((id) => [id, 'deleted'])) };
  });
  mock.method(console, 'error', () => {});
});
afterEach(() => mock.restoreAll());

describe('unsaved photo clean-up', () => {
  it('deletes old photos no design uses, and keeps recent and saved ones', async () => {
    await makeDesign({ images: [image('loopbook/test/cover'), image('loopbook/test/second')] });
    pages = [
      [
        photo('loopbook/test/cover'),
        photo('loopbook/test/second'),
        photo('loopbook/test/unsaved'),
        photo('loopbook/test/just-uploaded', RECENT),
        { public_id: 'loopbook/test/bad-date', created_at: 'unknown' },
      ],
    ];

    const result = await run();

    assert.deepEqual(deleteCalls, [['loopbook/test/unsaved']]);
    assert.deepEqual(result, {
      folder: 'loopbook/test',
      checked: 3,
      unused: ['loopbook/test/unsaved'],
      photos: 1,
      failed: 0,
    });
  });

  it('keeps photos on drafts, hidden designs and avatars', async () => {
    await makeDesign({ status: 'draft', images: [image('loopbook/test/draft')] });
    await makeDesign({ status: 'hidden', images: [image('loopbook/test/hidden')] });
    await makeUser('customer', {
      avatar: { url: 'https://x/a.png', publicId: 'loopbook/test/me' },
    });
    pages = [['draft', 'hidden', 'me'].map((id) => photo(`loopbook/test/${id}`))];

    assert.equal((await run()).photos, 0);
    assert.deepEqual(deleteCalls, []);
  });

  it('only asks for its own folder, and ignores anything else it is given', async () => {
    await makeDesign();
    pages = [
      [
        photo('other-project/logo'),
        photo('loopbook/prod/live'),
        photo('loopbook/refs/customer'),
        photo('loopbook/seed/cover'),
        photo('loopbook/testing/not-ours'),
        photo('loopbook/test/unsaved'),
      ],
    ];

    await run();

    assert.equal(listCalls[0].prefix, 'loopbook/test/');
    assert.deepEqual(deleteCalls, [['loopbook/test/unsaved']]);
  });

  it('reads every page and deletes at most 100 at a time', async () => {
    await makeDesign();
    const ids = Array.from({ length: 250 }, (_, i) => `loopbook/test/p${i}`);
    pages = [ids.slice(0, 200).map((id) => photo(id)), ids.slice(200).map((id) => photo(id))];

    const result = await run();

    assert.equal(listCalls.length, 2);
    assert.deepEqual(
      deleteCalls.map((c) => c.length),
      [100, 100, 50],
    );
    assert.deepEqual(deleteCalls.flat(), ids);
    assert.equal(result.photos, 250);
  });

  it('keeps a photo that is saved while the job is listing', async () => {
    await makeDesign();
    pages = [[photo('loopbook/test/late')]];
    const list = api.resources;
    mock.method(api, 'resources', async (options) => {
      const page = await list(options);
      await makeDesign({ images: [image('loopbook/test/late')] });
      return page;
    });

    await run();

    assert.deepEqual(deleteCalls, []);
  });

  it('refuses to delete anything when the database has no designs', async () => {
    pages = [[photo('loopbook/test/a')]];

    await assert.rejects(run(), /no designs/);
    assert.deepEqual(deleteCalls, []);
  });

  it('deletes nothing in a dry run', async () => {
    await makeDesign();
    pages = [[photo('loopbook/test/unsaved')]];

    const result = await run({ dryRun: true });

    assert.deepEqual(result.unused, ['loopbook/test/unsaved']);
    assert.equal(result.photos, 0);
    assert.deepEqual(deleteCalls, []);
  });

  it('counts photos Cloudinary could not delete', async () => {
    await makeDesign();
    pages = [[photo('loopbook/test/x'), photo('loopbook/test/y')]];
    mock.method(api, 'delete_resources', async () => {
      throw Object.assign(new Error('x'), { error: { message: 'Rate limited' } });
    });

    const result = await run();

    assert.equal(result.photos, 0);
    assert.equal(result.failed, 2);
  });

  it('deletes nothing when listing fails', async () => {
    await makeDesign();
    mock.method(api, 'resources', async () => {
      throw new Error('Cloudinary is down');
    });

    await assert.rejects(run(), /Cloudinary is down/);
    assert.deepEqual(deleteCalls, []);
  });
});
