/**
 * npm run seed          Adds (or refreshes) the sample content. Safe to run again.
 * npm run seed -- --reset   Removes everything the seed created.
 *
 * Only touches its own records: the categories, design slugs, demo accounts and shop in
 * src/seed/data.js, and images under loopbook/seed/ on Cloudinary. A design slug already used
 * by real content is skipped, never overwritten. Demo sign-in password: DEMO_PASSWORD in .env.
 */
import { CLOUDINARY_ROOT, getCloudinary } from '../config/cloudinary.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { loadEnv } from '../config/env.js';
import { Category } from '../models/Category.js';
import { Counter, nextNumber } from '../models/Counter.js';
import { CrocheterProfile } from '../models/CrocheterProfile.js';
import { Design } from '../models/Design.js';
import { RefreshSession } from '../models/RefreshSession.js';
import { Request } from '../models/Request.js';
import { User } from '../models/User.js';
import { coverSvg } from '../seed/art.js';
import {
  DEMO_OFFERINGS,
  DEMO_SHOP,
  DEMO_USERS,
  SEED_CATEGORIES,
  SEED_DESIGNS,
  SEED_ORIGINALS,
} from '../seed/data.js';
import { rowKey } from '../services/inbox.service.js';
import { makeTrackingCode } from '../utils/trackingCode.js';

const SEED_FOLDER = `${CLOUDINARY_ROOT}/seed`;
const DAY_MS = 86_400_000;
const ALL_DESIGNS = [...SEED_DESIGNS, ...SEED_ORIGINALS];
const log = (...args) => console.log(...args);

/** Seed-made designs have only seed images; anything else with the same slug is real content. */
const isSeedDesign = (design) =>
  design.images.length > 0 &&
  design.images.every((img) => img.publicId?.startsWith(`${SEED_FOLDER}/`));

async function uploadCover(design) {
  const svg = coverSvg(design);
  const result = await getCloudinary().uploader.upload(
    `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
    {
      folder: SEED_FOLDER,
      public_id: design.slug,
      format: 'png',
      overwrite: true,
      invalidate: true,
    },
  );
  return {
    url: result.secure_url,
    publicId: result.public_id,
    alt: `Illustration of the ${design.title}`,
  };
}

async function seedCategories() {
  const ids = {};
  for (const cat of SEED_CATEGORIES) {
    const existing =
      (await Category.findOne({ slug: cat.slug })) ??
      (await Category.findOne({ name: cat.name }).collation({ locale: 'en', strength: 2 }));
    ids[cat.slug] = (existing ?? (await Category.create(cat)))._id;
  }
  return ids;
}

async function seedUsers(password) {
  const users = {};
  for (const [key, spec] of Object.entries(DEMO_USERS)) {
    let user = await User.findOne({ email: spec.email }).select('+passwordHash');
    if (user?.role === 'admin')
      throw new Error(`${spec.email} is an admin account; refusing to touch it`);
    if (!user) user = new User({ name: spec.name, email: spec.email, role: spec.role });
    user.set({ name: spec.name, role: spec.role });
    // Without DEMO_PASSWORD the accounts exist but nobody can sign in to them.
    if (password) await user.setPassword(password);
    else if (!user.passwordHash) await user.setPassword(crypto.randomUUID() + crypto.randomUUID());
    await user.save();
    users[key] = user;
  }
  return users;
}

async function seedShop(crocheter) {
  const taken = await CrocheterProfile.findOne({
    handle: DEMO_SHOP.handle,
    user: { $ne: crocheter._id },
  });
  if (taken) throw new Error(`The shop handle "${DEMO_SHOP.handle}" belongs to a real shop`);
  return CrocheterProfile.findOneAndUpdate(
    { user: crocheter._id },
    { $set: { ...DEMO_SHOP, user: crocheter._id } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
}

async function seedDesign(spec, { categories, admin, crocheter }) {
  const existing = await Design.findOne({ slug: spec.slug });
  if (existing && !isSeedDesign(existing)) {
    log(`  skip ${spec.slug}: that slug is used by real content`);
    return null;
  }
  const image = await uploadCover(spec);
  const original = SEED_ORIGINALS.includes(spec);
  const { art, shop, share, category, ...content } = spec; // eslint-disable-line no-unused-vars
  const design = existing ?? new Design();
  design.set({
    ...content,
    category: categories[category],
    images: [image],
    status: 'published',
    terminology: 'US',
    createdBy: original ? crocheter._id : admin._id,
    owner: original ? crocheter._id : null,
    visibility: original && !share ? 'shop' : 'library',
    review: original ? (share ? 'approved' : 'none') : 'none',
    reviewReason: undefined,
    reviewedBy: original && share ? admin._id : undefined,
    reviewedAt: original && share ? (design.reviewedAt ?? new Date()) : undefined,
    patternPrivate: original && !share,
    hidden: undefined,
    video: undefined,
  });
  await design.save();
  return design;
}

/** A few orders so the demo crocheter's inbox and tracking pages aren't empty. Created once. */
async function seedRequests({ crocheter, customer, designs }) {
  if (await Request.exists({ crocheter: crocheter._id })) return 0;
  const bee = designs['little-bee-amigurumi'];
  const bunny = designs['mango-bunny'];
  const tote = designs['everyday-market-tote'];
  const ago = (days) => new Date(Date.now() - days * DAY_MS);
  const contact = { name: customer.name, whatsapp: '910000000000' };

  const specs = [
    bee && {
      design: bee,
      price: 449,
      deliveryDays: 6,
      status: 'sent',
      options: { colour: 'Classic yellow', notes: 'A gift for my niece' },
      timeline: [{ status: 'sent', by: 'customer', at: ago(0.2) }],
    },
    bunny && {
      design: bunny,
      price: 899,
      deliveryDays: 10,
      status: 'in_progress',
      options: { colour: 'Cream bunny', size: 'Standard' },
      timeline: [
        { status: 'sent', by: 'customer', at: ago(6) },
        { status: 'accepted', by: 'crocheter', at: ago(5.8) },
        { status: 'paid', by: 'crocheter', at: ago(5) },
        { status: 'in_progress', by: 'crocheter', at: ago(4) },
      ],
      completedRows: bunny.pattern.sections[0].rows
        .slice(0, 5)
        .map((row) => rowKey(bunny.pattern.sections[0], row)),
    },
    tote && {
      design: tote,
      price: 899,
      deliveryDays: 10,
      status: 'finished',
      options: { colour: 'Natural' },
      timeline: [
        { status: 'sent', by: 'customer', at: ago(30) },
        { status: 'accepted', by: 'crocheter', at: ago(29) },
        { status: 'paid', by: 'crocheter', at: ago(28) },
        { status: 'in_progress', by: 'crocheter', at: ago(27) },
        { status: 'shipped', by: 'crocheter', at: ago(20) },
        { status: 'finished', by: 'crocheter', at: ago(17) },
      ],
    },
  ].filter(Boolean);

  for (const s of specs) {
    const number = await nextNumber('request', 1001);
    await Request.create({
      number,
      trackingCode: makeTrackingCode(number),
      type: 'design',
      crocheter: crocheter._id,
      design: s.design._id,
      customer: contact,
      price: s.price,
      deliveryDays: s.deliveryDays,
      options: s.options,
      status: s.status,
      timeline: s.timeline,
      progress: { completedRows: s.completedRows ?? [] },
      createdAt: s.timeline[0].at,
    });
    await Design.updateOne({ _id: s.design._id }, { $inc: { 'stats.requests': 1 } });
  }
  return specs.length;
}

async function seed(env) {
  const admin = await User.findOne({ role: 'admin' }).sort({ createdAt: 1 }).select('_id').lean();
  if (!admin) throw new Error('No admin account yet. Run npm run create-admin first.');

  const categories = await seedCategories();
  log(`Categories: ${SEED_CATEGORIES.map((c) => c.name).join(', ')}`);

  const { customer, crocheter } = await seedUsers(env.DEMO_PASSWORD);
  const shop = await seedShop(crocheter);
  log(
    `Demo accounts: ${customer.email} (customer), ${crocheter.email} (crocheter, shop /shops/${shop.handle})`,
  );

  const designs = {};
  for (const spec of ALL_DESIGNS) {
    const design = await seedDesign(spec, { categories, admin, crocheter });
    if (design) designs[spec.slug] = design;
  }
  log(
    `Designs: ${Object.keys(designs).length} of ${ALL_DESIGNS.length} (${SEED_ORIGINALS.length} originals by Meera)`,
  );

  const offerings = [...SEED_ORIGINALS.map((o) => ({ slug: o.slug, ...o.shop })), ...DEMO_OFFERINGS]
    .filter((o) => designs[o.slug])
    .map((o) => ({
      design: designs[o.slug]._id,
      price: o.price,
      deliveryDays: o.deliveryDays,
      active: true,
    }));
  await CrocheterProfile.updateOne({ _id: shop._id }, { $set: { offerings } });
  log(`Shop offers ${offerings.length} designs`);

  const made = await seedRequests({ crocheter, customer, designs });
  log(made ? `Sample orders: ${made}` : 'Sample orders: already there');

  log(
    env.DEMO_PASSWORD
      ? '\nDemo accounts use the password in DEMO_PASSWORD.'
      : '\nDEMO_PASSWORD is not set, so nobody can sign in to the demo accounts yet. Add it to .env and run the seed again.',
  );
}

async function reset() {
  const users = await User.find({
    email: { $in: Object.values(DEMO_USERS).map((u) => u.email) },
    role: { $ne: 'admin' },
  })
    .select('_id')
    .lean();
  const userIds = users.map((u) => u._id);

  const slugs = ALL_DESIGNS.map((d) => d.slug);
  const designs = (await Design.find({ slug: { $in: slugs } })).filter(isSeedDesign);
  const designIds = designs.map((d) => d._id);

  const inUse = await Request.countDocuments({
    design: { $in: designIds },
    crocheter: { $nin: userIds },
  });
  if (inUse)
    throw new Error(
      `${inUse} real order(s) use seed designs; hide those designs instead of resetting`,
    );

  const requests = await Request.deleteMany({ crocheter: { $in: userIds } });
  await CrocheterProfile.deleteMany({ user: { $in: userIds } });
  await CrocheterProfile.updateMany({}, { $pull: { offerings: { design: { $in: designIds } } } });
  await User.updateMany({}, { $pull: { favourites: { $in: designIds } } });
  await Design.deleteMany({ _id: { $in: designIds } });
  await RefreshSession.deleteMany({ user: { $in: userIds } });
  await User.deleteMany({ _id: { $in: userIds } });

  let categories = 0;
  for (const cat of SEED_CATEGORIES) {
    const found = await Category.findOne({ slug: cat.slug }).select('_id').lean();
    if (found && !(await Design.exists({ category: found._id }))) {
      await Category.deleteOne({ _id: found._id });
      categories += 1;
    }
  }
  await getCloudinary().api.delete_resources_by_prefix(`${SEED_FOLDER}/`);
  // With no orders left at all, no number is in use: restart numbering at RQ-1001.
  if (!(await Request.exists({}))) await Counter.deleteOne({ _id: 'request' });

  log(
    `Removed ${designs.length} designs, ${userIds.length} demo accounts, ${requests.deletedCount} sample orders, ` +
      `${categories} unused categories and the seed images. Categories still in use were kept.`,
  );
}

const env = loadEnv();
try {
  await connectDB(env.MONGODB_URI, { dnsServers: env.DNS_SERVERS });
  await (process.argv.includes('--reset') ? reset() : seed(env));
} catch (err) {
  console.error(`Seed failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
