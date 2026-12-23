import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import request from 'supertest';

import { PASSWORD, clearDb, makeUser, resetRateLimits, startApp, stopApp } from './helpers/app.js';

const NEW_PASSWORD = 'a-brand-new-password';
const BREVO = 'https://api.brevo.com/v3/smtp/email';

let app;
let models;
let parseEnv;
let loadEnv;
let outbox; // emails handed to Brevo
let brevoStatus;

before(async () => {
  ({ app, models } = await startApp());
  ({ parseEnv, loadEnv } = await import('../src/config/env.js'));
});
after(stopApp);

beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
  outbox = [];
  brevoStatus = 201;
  mock.method(console, 'error', () => {});
  mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, BREVO);
    outbox.push({ headers: init.headers, ...JSON.parse(init.body) });
    return new Response(JSON.stringify({ code: 'x', message: 'y' }), { status: brevoStatus });
  });
});
afterEach(() => mock.restoreAll());

const post = (path, body) => request(app).post(`/api/v1/auth/${path}`).send(body);
const forgot = (email) => post('forgot-password', { email });
const reset = (token, password = NEW_PASSWORD) => post('reset-password', { token, password });
const login = (email, password) => post('login', { email, password });

/** The API answers before it sends, so give the email time to go out. */
async function waitFor(check) {
  for (let i = 0; i < 100; i += 1) {
    if (await check()) return;
    await sleep(20);
  }
  assert.fail('timed out waiting');
}
const settle = () => sleep(150);

/** Asks for a link and returns the token from the email. */
async function getToken(email) {
  const sent = outbox.length;
  await forgot(email).expect(200);
  await waitFor(() => outbox.length > sent);
  return outbox.at(-1).textContent.match(/#token=([\w-]+)/)[1];
}

const invalidLink = (res) => {
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'RESET_LINK_INVALID');
};

describe('forgot password', () => {
  it('emails a link to the public site and stores only a hash of the token', async () => {
    const { user } = await makeUser('customer');
    const token = await getToken(user.email.toUpperCase());

    const [email] = outbox;
    assert.equal(email.headers['api-key'], 'not-a-real-key');
    assert.deepEqual(email.to, [{ email: user.email }]);
    assert.equal(email.sender.email, 'hello@loopbook.test');
    const link = `http://localhost:5173/reset-password#token=${token}`;
    assert.ok(email.textContent.includes(link));
    assert.ok(email.htmlContent.includes(`href="${link}"`));

    const [saved] = await models.PasswordReset.find().lean();
    assert.ok(!JSON.stringify(saved).includes(token));
    const minutes = (saved.expiresAt - Date.now()) / 60_000;
    assert.ok(minutes > 29 && minutes <= 30, `${minutes} minutes`);
  });

  it('gives the same answer for an unknown email and an admin, and sends nothing', async () => {
    const { user } = await makeUser('customer');
    const admin = await makeUser('admin');
    const known = await forgot(user.email).expect(200);
    const unknown = await forgot('nobody@example.com').expect(200);
    const forAdmin = await forgot(admin.user.email).expect(200);

    assert.deepEqual(unknown.body, known.body);
    assert.deepEqual(forAdmin.body, known.body);
    await waitFor(() => outbox.length === 1);
    await settle();
    assert.deepEqual(
      outbox.map((e) => e.to[0].email),
      [user.email],
    );
  });

  it('stops emailing an account that already has 3 working links', async () => {
    const { user } = await makeUser('customer');
    for (let i = 0; i < 3; i += 1) await getToken(user.email);
    await forgot(user.email).expect(200);
    await settle();
    assert.equal(outbox.length, 3);
  });

  it('answers the same when the email service fails, and does not count that link', async () => {
    brevoStatus = 401;
    const { user } = await makeUser('customer');
    await forgot(user.email).expect(200);
    await waitFor(() => console.error.mock.callCount() > 0);
    const logged = console.error.mock.calls[0].arguments[0];
    assert.match(logged, /could not send a reset email: Brevo answered 401/);
    assert.ok(!logged.includes(user.email));
    assert.equal(await models.PasswordReset.countDocuments(), 0);
  });

  it('refuses an invalid email, and more than 5 an hour', async () => {
    await forgot('nope').expect(400);
    for (let i = 0; i < 4; i += 1) await forgot('nobody@example.com').expect(200);
    const res = await forgot('nobody@example.com').expect(429);
    assert.equal(res.body.error.code, 'TOO_MANY_REQUESTS');
  });

  it('says so when no email service is set up, whoever asks', async () => {
    const saved = { key: process.env.BREVO_API_KEY, from: process.env.EMAIL_FROM };
    Object.assign(process.env, { BREVO_API_KEY: '', EMAIL_FROM: '' });
    loadEnv();
    try {
      const res = await forgot('nobody@example.com').expect(503);
      assert.equal(res.body.error.code, 'EMAIL_UNAVAILABLE');
    } finally {
      Object.assign(process.env, { BREVO_API_KEY: saved.key, EMAIL_FROM: saved.from });
      loadEnv();
    }
  });

  it('needs both email settings or neither', () => {
    assert.throws(() => parseEnv({ ...process.env, EMAIL_FROM: '' }), /EMAIL_FROM is missing/);
    assert.throws(
      () => parseEnv({ ...process.env, BREVO_API_KEY: '' }),
      /BREVO_API_KEY is missing/,
    );
    assert.doesNotThrow(() => parseEnv({ ...process.env, BREVO_API_KEY: '', EMAIL_FROM: '' }));
  });
});

describe('reset password', () => {
  it('sets the new password, once', async () => {
    const { user } = await makeUser('crocheter');
    const token = await getToken(user.email);

    const res = await reset(token).expect(200);
    assert.equal(res.body.data.accessToken, undefined);
    await login(user.email, PASSWORD).expect(401);
    const signedIn = await login(user.email, NEW_PASSWORD).expect(200);
    assert.equal(signedIn.body.data.user.passwordChangedAt, undefined);
    // The new session works straight away.
    await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${signedIn.body.data.accessToken}`)
      .expect(200);

    invalidLink(await reset(token, 'yet-another-password'));
    await login(user.email, NEW_PASSWORD).expect(200);
  });

  it('works for only one of two requests racing with the same link', async () => {
    const { user } = await makeUser('customer');
    const token = await getToken(user.email);
    const results = await Promise.all([reset(token, 'first-password'), reset(token)]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  });

  it('signs the user out everywhere, and nobody else', async () => {
    const asha = await makeUser('customer');
    const ravi = await makeUser('customer');
    const signedIn = await login(asha.user.email, PASSWORD).expect(200);
    await login(ravi.user.email, PASSWORD).expect(200);
    const cookie = signedIn.headers['set-cookie'][0].split(';')[0];
    const token = await getToken(asha.user.email);
    await sleep(1100); // access tokens are dated in whole seconds

    await reset(token).expect(200);
    const refreshed = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie);
    assert.equal(refreshed.status, 401);
    const me = await request(app).get('/api/v1/auth/me').set('Authorization', asha.auth);
    assert.equal(me.status, 401);
    assert.equal(me.body.error.code, 'TOKEN_EXPIRED');
    await request(app).get('/api/v1/auth/me').set('Authorization', ravi.auth).expect(200);
  });

  it('cancels the other links of that account', async () => {
    const { user } = await makeUser('customer');
    const first = await getToken(user.email);
    const second = await getToken(user.email);
    await reset(first).expect(200);
    invalidLink(await reset(second));
  });

  it('refuses an expired or made-up link, and an account that is now an admin', async () => {
    const { user } = await makeUser('customer');
    const expired = await getToken(user.email);
    await models.PasswordReset.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    invalidLink(await reset(expired));
    invalidLink(await reset('made-up'));

    const token = await getToken(user.email);
    await models.User.updateOne({ _id: user._id }, { role: 'admin' });
    invalidLink(await reset(token));
  });

  it('keeps the link when the new password is too short', async () => {
    const { user } = await makeUser('customer');
    const token = await getToken(user.email);
    const res = await reset(token, 'short').expect(400);
    assert.ok(res.body.error.fields.password);
    await reset(token).expect(200);
  });

  it('allows 10 attempts per 15 minutes', async () => {
    for (let i = 0; i < 10; i += 1) await reset('made-up').expect(400);
    await reset('made-up').expect(429);
  });
});
