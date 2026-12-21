import { CLOUDINARY_ROOT, getCloudinary } from '../config/cloudinary.js';
import { Request } from '../models/Request.js';

/** Orders that are over: delivered (finished), declined or cancelled. */
export const CLOSED_STATUSES = ['finished', 'declined', 'cancelled'];
export const KEEP_DAYS = 60;
const BATCH = 100; // Cloudinary deletes at most 100 images per call.
const DAY_MS = 86_400_000;

/**
 * Deletes from Cloudinary, returning the ids that are now gone ("deleted" or already
 * "not_found"). Ids outside loopbook/refs/ are never touched. A failed call returns none.
 */
async function deleteFromCloudinary(publicIds) {
  const ours = publicIds.filter((id) => id?.startsWith(`${CLOUDINARY_ROOT}/refs/`));
  const gone = new Set();
  for (let i = 0; i < ours.length; i += BATCH) {
    const batch = ours.slice(i, i + BATCH);
    try {
      const result = await getCloudinary().api.delete_resources(batch, {
        resource_type: 'image',
        invalidate: true,
      });
      for (const [id, state] of Object.entries(result.deleted ?? {})) {
        if (state === 'deleted' || state === 'not_found') gone.add(id);
      }
    } catch (err) {
      console.error(
        `[cleanup-refs] Cloudinary delete failed: ${err.error?.message ?? err.message}`,
      );
    }
  }
  return gone;
}

/**
 * Deletes custom orders' reference photos KEEP_DAYS after the order closed, so storage stays
 * in the free tier. Only photos Cloudinary confirms gone are removed from the order, so a
 * failed run is simply retried next time. Safe to run often and from several places.
 */
export async function cleanupOldRefs({ now = new Date(), keepDays = KEEP_DAYS, limit = 500 } = {}) {
  const cutoff = new Date(now.getTime() - keepDays * DAY_MS);
  const requests = await Request.find({
    type: 'custom',
    status: { $in: CLOSED_STATUSES },
    'custom.references.0': { $exists: true },
    // Closed on or before the cutoff (the timeline entry for the closing status).
    timeline: { $elemMatch: { status: { $in: CLOSED_STATUSES }, at: { $lte: cutoff } } },
  })
    .select('number custom.references')
    .limit(limit)
    .lean();

  const ids = requests.flatMap((r) => r.custom.references.map((ref) => ref.publicId));
  const gone = await deleteFromCloudinary(ids);

  let cleaned = 0;
  let photos = 0;
  for (const request of requests) {
    const removed = request.custom.references.filter(
      (ref) => gone.has(ref.publicId) || !ref.publicId?.startsWith(`${CLOUDINARY_ROOT}/refs/`),
    );
    if (!removed.length) continue;
    const allGone = removed.length === request.custom.references.length;
    await Request.updateOne(
      { _id: request._id },
      {
        $pull: { 'custom.references': { publicId: { $in: removed.map((ref) => ref.publicId) } } },
        ...(allGone ? { $set: { 'custom.referencesRemovedAt': now } } : {}),
      },
    );
    cleaned += 1;
    photos += removed.length;
  }

  const ours = ids.filter((id) => id?.startsWith(`${CLOUDINARY_ROOT}/refs/`));
  // Photos that couldn't be deleted this time; they are tried again on the next run.
  const failed = ours.filter((id) => !gone.has(id)).length;
  return { checked: requests.length, cleaned, photos, failed };
}

/** Runs now, then every `everyMs`. Errors are logged, never thrown. Returns a stop function. */
export function scheduleRefCleanup({ everyMs = DAY_MS } = {}) {
  const run = async () => {
    try {
      const result = await cleanupOldRefs();
      if (result.checked) console.log('[cleanup-refs]', result);
    } catch (err) {
      console.error(`[cleanup-refs] run failed: ${err.message}`);
    }
  };
  const first = setTimeout(run, 30_000).unref(); // after start-up settles
  const timer = setInterval(run, everyMs).unref();
  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}
