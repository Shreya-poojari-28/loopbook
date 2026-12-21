import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import { generate, generateSecret } from 'otplib';
import request from 'supertest';

import { PASSWORD, clearDb, makeUser, resetRateLimits, startApp, stopApp } from './helpers/app.js';

let app;
let models;

before(async () => ({ app, models } = await startApp()));
after(stopApp);
beforeEach(async () => {
  await clearDb();
  await resetRateLimits();
});

/** The refresh cookie is Secure, so Supertest's cookie jar won't resend it over http; carry it by hand. */
const refreshCookie = (res) =>
  res.headers['set-cookie']
    ?.find((c) => c.startsWith('refreshToken=') && !c.startsWith('refreshToken=;'))
    ?.split(';')[0];

describe('health', () => {
  it('reports ok', async () => {
    const res = await request(app).get('/api/v1/health').expect(200);
    assert.equal(res.body.success, true);
  });

  it('answers unknown routes with the standard 404 shape', async () => {
    const res = await request(app).get('/api/v1/nope').expect(404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });
});

describe('register', () => {
  it('creates a customer by default and signs them in', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Asha', email: 'Asha@Example.com', password: PASSWORD })
      .expect(201);
    assert.equal(res.body.data.user.role, 'customer');
    assert.equal(res.body.data.user.email, 'asha@example.com');
    assert.ok(res.body.data.accessToken);
    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.ok(refreshCookie(res), 'sets the refresh cookie');
    assert.match(res.headers['set-cookie'].join(';'), /HttpOnly/i);
  });

  it('lets a crocheter sign up', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Meera', email: 'meera@example.com', password: PASSWORD, role: 'crocheter' })
      .expect(201);
    assert.equal(res.body.data.user.role, 'crocheter');
  });

  it('never creates an admin', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Eve', email: 'eve@example.com', password: PASSWORD, role: 'admin' })
      .expect(400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(res.body.error.fields.role);
    assert.equal(await models.User.countDocuments(), 0);
  });

  it('refuses a duplicate email, ignoring case', async () => {
    await makeUser('customer', { email: 'taken@example.com' });
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Two', email: 'TAKEN@example.com', password: PASSWORD })
      .expect(409);
    assert.equal(res.body.success, false);
  });

  it('reports every invalid field', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short' })
      .expect(400);
    assert.deepEqual(Object.keys(res.body.error.fields).sort(), ['email', 'name', 'password']);
  });
});

describe('login, me, refresh, logout', () => {
  it('signs in and returns the user from /me', async () => {
    const { user } = await makeUser('crocheter');
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: PASSWORD })
      .expect(200);
    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`)
      .expect(200);
    assert.equal(me.body.data.user.id, String(user._id));
    assert.equal(me.body.data.user.role, 'crocheter');
  });

  it('gives the same message for a wrong password and an unknown email', async () => {
    const { user } = await makeUser();
    const wrong = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'nope-nope' })
      .expect(401);
    const unknown = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ghost@example.com', password: 'nope-nope' })
      .expect(401);
    assert.equal(wrong.body.error.message, unknown.body.error.message);
  });

  it('rejects a missing, malformed or forged token', async () => {
    await request(app).get('/api/v1/auth/me').expect(401);
    await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer abc.def.ghi')
      .expect(401);
    await request(app).get('/api/v1/auth/me').set('Authorization', 'Basic abc').expect(401);
  });

  it('rejects the token of a deleted account', async () => {
    const { user, auth } = await makeUser();
    await models.User.deleteOne({ _id: user._id });
    await request(app).get('/api/v1/auth/me').set('Authorization', auth).expect(401);
  });

  it('rotates the refresh cookie, refuses an old one, and logs out', async () => {
    const { user } = await makeUser();
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: PASSWORD })
      .expect(200);
    const first = refreshCookie(login);
    assert.ok(first);

    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', first)
      .expect(200);
    assert.ok(refreshed.body.data.accessToken);
    const second = refreshCookie(refreshed);
    assert.ok(second && second !== first, 'a new refresh token is issued');

    await request(app).post('/api/v1/auth/logout').set('Cookie', second).expect(204);
    await request(app).post('/api/v1/auth/refresh').set('Cookie', second).expect(401);
  });

  it('refuses refresh without a cookie', async () => {
    await request(app).post('/api/v1/auth/refresh').expect(401);
  });

  it('rate-limits repeated sign-in attempts', async () => {
    const statuses = [];
    for (let i = 0; i < 11; i += 1) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'x@example.com', password: 'wrong-pass' });
      statuses.push(res.status);
    }
    assert.deepEqual(statuses.slice(0, 10), Array(10).fill(401));
    assert.equal(statuses[10], 429);
  });
});

describe('hidden admin login', () => {
  async function makeAdmin() {
    const secret = generateSecret();
    const { user } = await makeUser('admin', { totpSecret: secret });
    return { user, secret };
  }

  it('needs the password and a current authenticator code', async () => {
    const { user, secret } = await makeAdmin();
    const res = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: user.email, password: PASSWORD, code: await generate({ secret }) })
      .expect(200);
    assert.equal(res.body.data.user.role, 'admin');
    assert.ok(res.body.data.sessionExpiresAt);
  });

  it('refuses a wrong code, and a code used twice', async () => {
    const { user, secret } = await makeAdmin();
    const code = await generate({ secret });
    const wrong = code === '000000' ? '111111' : '000000';
    await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: user.email, password: PASSWORD, code: wrong })
      .expect(401);
    await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: user.email, password: PASSWORD, code })
      .expect(200);
    await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: user.email, password: PASSWORD, code })
      .expect(401);
  });

  it("doesn't reveal whether an account is an admin", async () => {
    const { user } = await makeUser('crocheter');
    const notAdmin = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: user.email, password: PASSWORD, code: '123456' })
      .expect(401);
    const { user: admin } = await makeAdmin();
    const badPassword = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: admin.email, password: 'wrong-password', code: '123456' })
      .expect(401);
    assert.equal(notAdmin.body.error.message, badPassword.body.error.message);
  });

  it('allows 5 attempts per 15 minutes', async () => {
    const statuses = [];
    for (let i = 0; i < 6; i += 1) {
      const res = await request(app)
        .post('/api/v1/auth/admin/login')
        .send({ email: 'a@example.com', password: 'x', code: '123456' });
      statuses.push(res.status);
    }
    assert.equal(statuses[4], 401);
    assert.equal(statuses[5], 429);
  });
});
