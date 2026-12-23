import { designFolder, getCloudinary } from '../config/cloudinary.js';
import { Design } from '../models/Design.js';
import { User } from '../models/User.js';
import { deleteImages } from '../services/media.service.js';

/** Long enough that a photo in an editor someone still has open is left alone. */
export const KEEP_HOURS = 24;
const BATCH = 100; // Cloudinary deletes at most 100 images per call.
const PAGE = 500; // and lists at most 500.
const HOUR_MS = 3_600_000;

/** Public ids in `folder` uploaded on or before the cutoff. */
async function listOldUploads(folder, cutoff) {
  const ids = [];
  let cursor;
  do {
    const page = await getCloudinary().api.resources({
      resource_type: 'image',
      type: 'upload',
      prefix: `${folder}/`,
      max_results: PAGE,
      ...(cursor ? { next_cursor: cursor } : {}),
    });
    for (const { public_id: id, created_at: createdAt } of page.resources) {
      // Checked again here: the account is shared, so nothing outside the folder may get through.
      if (id.startsWith(`${folder}/`) && new Date(createdAt) <= cutoff) ids.push(id);
    }
    cursor = page.next_cursor;
  } while (cursor);
  return ids;
}

/** Which of these photos are saved on a design (whatever its status) or used as an avatar. */
async function findUsed(ids) {
  const [designs, users] = await Promise.all([
    Design.find({ 'images.publicId': { $in: ids } })
      .select('images.publicId')
      .lean(),
    User.find({ 'avatar.publicId': { $in: ids } })
      .select('avatar.publicId')
      .lean(),
  ]);
  return new Set([
    ...designs.flatMap((d) => d.images.map((img) => img.publicId)),
    ...users.map((u) => u.avatar.publicId),
  ]);
}

/**
 * Deletes design photos that were uploaded but never saved: removed before saving, or the page
 * was closed mid-edit. Only looks in this environment's own folder (loopbook/prod on the live
 * API, loopbook/dev locally), because only this environment's database knows what is in use.
 * Anything that couldn't be deleted is tried again next time.
 * @param {{ now?: Date, keepHours?: number, dryRun?: boolean }} [options] dryRun deletes nothing
 */
export async function cleanupUnsavedUploads({
  now = new Date(),
  keepHours = KEEP_HOURS,
  dryRun = false,
} = {}) {
  const folder = designFolder();
  const old = await listOldUploads(folder, new Date(now.getTime() - keepHours * HOUR_MS));
  const result = { folder, checked: old.length, unused: [], photos: 0, failed: 0 };
  if (!old.length) return result;

  // An empty database would make every photo look unused: more likely the wrong database.
  if (!(await Design.exists({}))) {
    throw new Error(`the database has no designs, so nothing in ${folder}/ was deleted`);
  }

  for (let i = 0; i < old.length; i += BATCH) {
    const batch = old.slice(i, i + BATCH);
    // Looked up right before deleting, so a photo saved since the listing is kept.
    const used = await findUsed(batch);
    const unused = batch.filter((id) => !used.has(id));
    result.unused.push(...unused);
    if (dryRun || !unused.length) continue;
    const { deleted, failed } = await deleteImages(unused);
    result.photos += deleted.length;
    result.failed += failed.length;
  }
  return result;
}
