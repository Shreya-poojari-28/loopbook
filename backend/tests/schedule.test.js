import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';

import { scheduleCleanup } from '../src/jobs/schedule.js';

const DAY_MS = 86_400_000;
const settle = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }));
afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
});

describe('scheduleCleanup', () => {
  it('runs shortly after start, then daily, until stopped', () => {
    const job = mock.fn(async () => ({ photos: 0, failed: 0 }));
    const stop = scheduleCleanup('test', job);

    assert.equal(job.mock.callCount(), 0);
    mock.timers.tick(30_000);
    assert.equal(job.mock.callCount(), 1);
    mock.timers.tick(DAY_MS);
    assert.equal(job.mock.callCount(), 2);
    stop();
    mock.timers.tick(DAY_MS * 2);
    assert.equal(job.mock.callCount(), 2);
  });

  it('logs a failed run and tries again the next day', async () => {
    const error = mock.method(console, 'error', () => {});
    const job = mock.fn(async () => {
      throw { error: { message: 'Rate limited' } }; // the shape Cloudinary rejects with
    });
    const stop = scheduleCleanup('test', job);

    mock.timers.tick(30_000);
    await settle();
    assert.deepEqual(error.mock.calls[0].arguments, ['[test] run failed: Rate limited']);
    mock.timers.tick(DAY_MS);
    assert.equal(job.mock.callCount(), 2);
    stop();
  });
});
