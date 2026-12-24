/**
 * npm run add-tutorials              Lists the YouTube tutorial designs that would be added.
 * npm run add-tutorials -- --save    Adds them, published, with a drawn cover each.
 *
 * Safe to run again: a tutorial whose video or slug is already used by a design is skipped,
 * except that --save also updates its clip (the part of the video showing the finished item).
 * The list is in src/seed/tutorials.js. Videos are embedded and credited, never copied.
 */
import { CLOUDINARY_ROOT, getCloudinary } from '../config/cloudinary.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { loadEnv } from '../config/env.js';
import { Category } from '../models/Category.js';
import { Design } from '../models/Design.js';
import { User } from '../models/User.js';
import { coverSvg } from '../seed/art.js';
import { TUTORIALS } from '../seed/tutorials.js';
import { slugify } from '../utils/slugify.js';

const FOLDER = `${CLOUDINARY_ROOT}/tutorials`;
const AT_ONCE = 5;
const PALETTES = [
  { bg: '#FDE7C8', fg: '#E8833A', accent: '#6BA368' },
  { bg: '#E3F1E8', fg: '#3E8E63', accent: '#F2B705' },
  { bg: '#FCE1E4', fg: '#E0607E', accent: '#F6A94A' },
  { bg: '#E4E8F7', fg: '#5B6BC4', accent: '#E58FB0' },
  { bg: '#E6F4F7', fg: '#4596A8', accent: '#F0C24B' },
  { bg: '#F3E9DC', fg: '#A0673A', accent: '#D45D97' },
  { bg: '#F1E6F7', fg: '#8E5BB0', accent: '#F0C24B' },
];

// Things people expect in one colour; everything else takes turns through PALETTES.
const [orange, green, pink, , teal] = PALETTES;
const red = { bg: '#FCE1E4', fg: '#D9434E' };
const NATURAL = {
  frog: green,
  turtle: green,
  dino: green,
  strawberry: red,
  apple: red,
  mushroom: red,
  axolotl: pink,
  whale: teal,
  bird: { bg: orange.bg, fg: '#F2B933' },
  elephant: { bg: '#E4E8F7', fg: '#8593A8' },
};

async function uploadCover({ slug, title, shape }, palette) {
  const svg = coverSvg({ title, art: { ...palette, shape }, caption: 'Loopbook' });
  const { secure_url: url, public_id: publicId } = await getCloudinary().uploader.upload(
    `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
    { folder: FOLDER, public_id: slug, format: 'png', overwrite: true },
  );
  return { url, publicId, alt: `Illustration for ${title}` };
}

async function addDesign(item, { categories, admin }) {
  const { youtubeId, title, category, difficulty, creator, channel, videoTitle } = item;
  const image = await uploadCover(
    item,
    NATURAL[item.shape] ?? PALETTES[item.index % PALETTES.length],
  );
  await Design.create({
    title,
    slug: item.slug,
    description: `${title}, made by following ${creator}'s video tutorial "${videoTitle}". The full video is in the make kit.`,
    images: [image],
    category: categories.get(category),
    tags: [category.replace('-', ' '), 'video tutorial'],
    difficulty,
    video: { youtubeId, clip: item.clip },
    credit: { name: creator, url: channel },
    status: 'published',
    createdBy: admin._id,
  });
}

const env = loadEnv();
const save = process.argv.includes('--save');
try {
  await connectDB(env.MONGODB_URI, { dnsServers: env.DNS_SERVERS });
  const [admin, found, existing] = await Promise.all([
    User.findOne({ role: 'admin' }).sort({ createdAt: 1 }).select('_id').lean(),
    Category.find().select('slug').lean(),
    Design.find().select('slug video.youtubeId').lean(),
  ]);
  if (!admin) throw new Error('No admin account yet. Run npm run create-admin first.');
  const categories = new Map(found.map((c) => [c.slug, c._id]));
  const used = new Set(existing.flatMap((d) => [d.slug, d.video?.youtubeId]));

  const items = TUTORIALS.map((t, index) => ({ ...t, index, slug: slugify(t.title, 70) }));
  const missing = [...new Set(items.map((t) => t.category))].filter((c) => !categories.has(c));
  if (missing.length) throw new Error(`Add these categories first: ${missing.join(', ')}`);

  const todo = items.filter((t) => !used.has(t.slug) && !used.has(t.youtubeId));
  console.log(`${todo.length} to add, ${items.length - todo.length} already there.`);

  if (!save) {
    for (const t of todo) console.log(`  ${t.category}: ${t.title} (${t.creator})`);
    if (todo.length) console.log('Nothing was saved. Add -- --save to add these.');
  } else {
    const queue = [...todo];
    const failed = [];
    const worker = async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        try {
          await addDesign(item, { categories, admin });
        } catch (err) {
          failed.push(`${item.slug}: ${err.error?.message ?? err.message}`);
        }
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    console.log(`Added ${todo.length - failed.length}.`);
    for (const line of failed) console.error(`  failed ${line}`);

    const withClip = items.filter((t) => t.clip && !todo.includes(t));
    const { modifiedCount } = await Design.bulkWrite(
      withClip.map(({ youtubeId, clip }) => ({
        updateOne: {
          filter: { 'video.youtubeId': youtubeId, owner: null },
          update: { $set: { 'video.clip': clip } },
        },
      })),
    );
    console.log(`Updated ${modifiedCount} clip(s).`);
    process.exitCode = failed.length ? 1 : 0;
  }
} catch (err) {
  console.error(`Adding tutorials failed: ${err.error?.message ?? err.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
