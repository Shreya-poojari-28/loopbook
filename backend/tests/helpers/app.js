/**
 * Test harness: a throwaway in-memory MongoDB per test file, and an app configured
 * only with test values. Nothing here can reach the real Atlas database or Cloudinary.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongo;
let modules;

/** Every config value the API reads, set before anything loads .env (which never overrides). */
function setTestEnv(uri) {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    PORT: '5999', // never listened on: Supertest binds its own ephemeral port
    MONGODB_URI: uri,
    JWT_ACCESS_SECRET: 'test-access-secret-0123456789-abcdefghijklmnop',
    JWT_REFRESH_SECRET: 'test-refresh-secret-0123456789-abcdefghijklmno',
    // Two frontends, like production (the site and a local dev server); links use the first.
    CLIENT_URL: 'http://localhost:5173, http://localhost:2500/',
    // Dummy keys: any accidental Cloudinary call fails instead of touching the real account.
    CLOUDINARY_CLOUD_NAME: 'loopbook-test',
    CLOUDINARY_API_KEY: '000000000000000',
    CLOUDINARY_API_SECRET: 'not-a-real-secret',
    // Tests that send email replace fetch first; this key is refused by the real Brevo.
    BREVO_API_KEY: 'not-a-real-key',
    EMAIL_FROM: 'hello@loopbook.test',
    DNS_SERVERS: '',
    DEMO_PASSWORD: '',
  });
}

/** Starts MongoDB + the app. Call once per test file (in `before`). */
export async function startApp() {
  // Generous: the first start after download (or on a busy CI runner) can be slow.
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
  const uri = mongo.getUri('loopbook-test');
  if (!/^mongodb:\/\/127\.0\.0\.1:\d+\//.test(uri)) {
    throw new Error(`Refusing to run tests against a non-local database: ${uri}`);
  }
  setTestEnv(uri);

  const { loadEnv } = await import('../../src/config/env.js');
  const env = loadEnv();
  if (env.MONGODB_URI !== uri) throw new Error('Test env was not applied');

  const { connectDB } = await import('../../src/config/db.js');
  const { createApp } = await import('../../src/app.js');
  await connectDB(env.MONGODB_URI, { attempts: 1 });

  modules = {
    User: (await import('../../src/models/User.js')).User,
    Design: (await import('../../src/models/Design.js')).Design,
    Category: (await import('../../src/models/Category.js')).Category,
    CrocheterProfile: (await import('../../src/models/CrocheterProfile.js')).CrocheterProfile,
    PasswordReset: (await import('../../src/models/PasswordReset.js')).PasswordReset,
    Request: (await import('../../src/models/Request.js')).Request,
    tokens: await import('../../src/services/token.service.js'),
    limits: await import('../../src/middleware/rateLimit.js'),
  };
  // Build indexes now so unique rules (emails, slugs) apply from the first test.
  await Promise.all(
    Object.values(modules)
      .filter((m) => m?.init)
      .map((m) => m.init()),
  );

  return { app: createApp({ clientUrls: env.CLIENT_URL }), models: modules };
}

export async function stopApp() {
  const { disconnectDB } = await import('../../src/config/db.js');
  await disconnectDB();
  await mongo?.stop();
}

/** Empties every collection, so each test starts clean. */
export async function clearDb() {
  const mongoose = (await import('mongoose')).default;
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

/** Rate limits are in memory per IP; reset them for the loopback addresses Supertest uses. */
export async function resetRateLimits() {
  // Everything exported is a limiter, except the function that makes them.
  for (const limiter of Object.values(modules.limits).filter((l) => l.resetKey)) {
    for (const ip of ['127.0.0.1', '::ffff:127.0.0.1', '::1']) await limiter.resetKey(ip);
  }
}

export const PASSWORD = 'correct-horse-battery';

/** Creates a user straight in the database and returns it with a ready access token. */
export async function makeUser(role = 'customer', overrides = {}) {
  const { User, tokens } = modules;
  const n = Math.random().toString(36).slice(2, 8);
  const user = new User({
    name: `Test ${role}`,
    email: `${role}-${n}@example.com`,
    role,
    ...overrides,
  });
  await user.setPassword(PASSWORD);
  await user.save();
  return {
    user,
    token: await tokens.signAccessToken(user._id),
    auth: `Bearer ${await tokens.signAccessToken(user._id)}`,
  };
}

/** A crocheter with a shop. */
export async function makeShop(extra = {}) {
  const crocheter = await makeUser('crocheter');
  const handle = `shop-${Math.random().toString(36).slice(2, 8)}`;
  const shop = await modules.CrocheterProfile.create({
    user: crocheter.user._id,
    handle,
    displayName: 'Test Shop',
    whatsapp: '919876543210',
    paymentNote: 'UPI: test@upi',
    ...extra,
  });
  return { ...crocheter, shop, handle };
}

/** A published library design with a pattern, offered by `shop` if given. */
export async function makeDesign({ shop, price = 500, deliveryDays = 7, ...fields } = {}) {
  const { Category, Design, User, CrocheterProfile } = modules;
  const category =
    (await Category.findOne({ slug: 'test-cat' })) ??
    (await Category.create({ name: 'Test category', slug: 'test-cat' }));
  const admin = (await User.findOne({ role: 'admin' })) ?? (await makeUser('admin')).user;
  const n = Math.random().toString(36).slice(2, 8);
  const design = await Design.create({
    title: `Test Design ${n}`,
    slug: `test-design-${n}`,
    category: category._id,
    difficulty: 'easy',
    createdBy: admin._id,
    images: [
      {
        url: 'https://res.cloudinary.com/x/image/upload/v1/loopbook/test/a.png',
        publicId: 'loopbook/test/a',
        alt: 'a',
      },
    ],
    status: 'published',
    pattern: {
      sections: [
        {
          title: 'Body',
          rows: [
            { label: 'R1', text: '6 sc in MR' },
            { label: 'R2', text: 'inc x6' },
          ],
        },
      ],
    },
    ...fields,
  });
  if (shop) {
    await CrocheterProfile.updateOne(
      { _id: shop._id },
      { $push: { offerings: { design: design._id, price, deliveryDays, active: true } } },
    );
  }
  return design;
}
