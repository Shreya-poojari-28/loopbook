import { Design } from '../models/Design.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

import { toCard } from './gallery.service.js';

/** Most designs one account can save. Keeps the user document small. */
export const MAX_FAVOURITES = 500;

/** Only published designs can be saved; anything else looks missing, like the design page. */
async function findSaveable(designId) {
  const design = await Design.findOne({ _id: designId, status: 'published' }).select('_id').lean();
  if (!design) throw ApiError.notFound('Design not found');
  return design;
}

async function countOf(designId) {
  const design = await Design.findById(designId).select('stats.favourites').lean();
  return design?.stats?.favourites ?? 0;
}

/**
 * POST /users/me/favourites/:designId. Saving a design twice changes nothing.
 * The design's favourites count only moves when the user's list actually changed.
 */
export async function saveFavourite(user, designId) {
  await findSaveable(designId);

  const added = await User.updateOne(
    {
      _id: user._id,
      favourites: { $ne: designId },
      [`favourites.${MAX_FAVOURITES - 1}`]: { $exists: false },
    },
    { $push: { favourites: designId } },
  );

  if (added.modifiedCount) {
    await Design.updateOne({ _id: designId }, { $inc: { 'stats.favourites': 1 } });
  } else {
    const already = await User.exists({ _id: user._id, favourites: designId });
    if (!already) {
      throw new ApiError(
        409,
        'FAVOURITES_FULL',
        `You can save up to ${MAX_FAVOURITES} designs. Remove one to save another.`,
      );
    }
  }

  return { designId: String(designId), saved: true, favourites: await countOf(designId) };
}

/**
 * DELETE /users/me/favourites/:designId. Removing a design that isn't saved changes nothing,
 * and works even if the design has since been hidden.
 */
export async function removeFavourite(user, designId) {
  const removed = await User.updateOne(
    { _id: user._id, favourites: designId },
    { $pull: { favourites: designId } },
  );
  if (removed.modifiedCount) {
    await Design.updateOne(
      { _id: designId, 'stats.favourites': { $gt: 0 } },
      { $inc: { 'stats.favourites': -1 } },
    );
  }
  return { designId: String(designId), saved: false, favourites: await countOf(designId) };
}

/**
 * GET /users/me/favourites. Saved designs as gallery cards, most recently saved first.
 * Drafts and hidden designs drop out of the list (they stay saved, and come back if
 * the design is published again); `total` counts only the designs shown.
 */
export async function listFavourites(user, { page, limit }) {
  const { favourites = [] } = (await User.findById(user._id).select('favourites').lean()) ?? {};
  const newestFirst = [...favourites].reverse().map(String);

  const docs = await Design.find({ _id: { $in: newestFirst }, status: 'published' })
    .select('title slug images category difficulty estimatedHours tags owner publishedAt')
    .populate('category', 'name slug')
    .populate('owner', 'name')
    .lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  const shown = newestFirst.filter((id) => byId.has(id));

  const total = shown.length;
  const items = shown.slice((page - 1) * limit, page * limit).map((id) => toCard(byId.get(id)));
  return { items, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}
