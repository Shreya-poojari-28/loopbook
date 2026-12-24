/**
 * npm run cover-photos              Lists the designs that would get a photo cover.
 * npm run cover-photos -- --save    Uploads the photos and makes them the covers, with credits.
 * npm run cover-photos -- --undo    Puts the drawn covers back and removes the credits.
 *
 * The photos are openly licensed and listed in src/seed/cover-photos.js. Only designs that still
 * have their drawn cover are changed, so a cover chosen in the admin editor is never replaced.
 */
import { setTimeout as wait } from 'node:timers/promises';
import { CLOUDINARY_ROOT, getCloudinary } from '../config/cloudinary.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { loadEnv } from '../config/env.js';
import { Design } from '../models/Design.js';
import { COVER_PHOTOS } from '../seed/cover-photos.js';

const DRAWN = `${CLOUDINARY_ROOT}/tutorials`;
const PHOTOS = `${CLOUDINARY_ROOT}/cover-photos`;
const NOTE = '\n\nThe cover photo shows a similar item, not this exact design.';
// Wikimedia refuses quick downloads, so go one at a time.
const PAUSE = 1500;

const creditFor = ({ name, by, license, licenseUrl, page }) =>
  `${NOTE} Photo: "${name}" by ${by}, ${license}${licenseUrl ? ` (${licenseUrl})` : ''}, from ${page}`;

async function download(src) {
  for (let tries = 1; ; tries += 1) {
    const res = await fetch(src, {
      headers: { 'User-Agent': 'cover-photos/1.0' },
      signal: AbortSignal.timeout(30_000),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status !== 429 || tries === 3) throw new Error(`the photo site answered ${res.status}`);
    await wait(10_000);
  }
}

async function usePhoto(design, photo) {
  const file = await download(photo.src);
  const { secure_url: url, public_id: publicId } = await getCloudinary().uploader.upload(
    `data:image/jpeg;base64,${file.toString('base64')}`,
    { folder: PHOTOS, public_id: design.slug, overwrite: true },
  );
  design.images[0] = { url, publicId, alt: `A crocheted item similar to ${design.title}` };
  design.description += creditFor(photo);
  await design.save();
}

async function useDrawing(design) {
  const publicId = `${DRAWN}/${design.slug}`;
  const { secure_url: url } = await getCloudinary().api.resource(publicId);
  design.images[0] = { url, publicId, alt: `Illustration for ${design.title}` };
  design.description = design.description.split(NOTE)[0];
  await design.save();
}

const env = loadEnv();
const undo = process.argv.includes('--undo');
const save = process.argv.includes('--save');
try {
  await connectDB(env.MONGODB_URI, { dnsServers: env.DNS_SERVERS });
  const photos = new Map(COVER_PHOTOS.map((p) => [p.slug, p]));
  const designs = await Design.find({ slug: { $in: [...photos.keys()] } });
  const from = undo ? PHOTOS : DRAWN;
  const todo = designs.filter((d) => d.images[0]?.publicId === `${from}/${d.slug}`);
  console.log(`${todo.length} to change, ${photos.size - todo.length} left as they are.`);

  if (!save && !undo) {
    for (const { slug } of todo) {
      const { name, by, license } = photos.get(slug);
      console.log(`  ${slug}: "${name}" by ${by} (${license})`);
    }
    if (todo.length) console.log('Nothing was saved. Add -- --save to use these photos.');
  } else {
    let failed = 0;
    for (const design of todo) {
      try {
        if (undo) {
          await useDrawing(design);
        } else {
          await usePhoto(design, photos.get(design.slug));
          await wait(PAUSE);
        }
      } catch (err) {
        failed += 1;
        console.error(`  failed ${design.slug}: ${err.error?.message ?? err.message}`);
      }
    }
    console.log(`Changed ${todo.length - failed}.`);
    process.exitCode = failed ? 1 : 0;
  }
} catch (err) {
  console.error(`Changing covers failed: ${err.error?.message ?? err.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
