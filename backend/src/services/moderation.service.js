import { Design } from '../models/Design.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * PATCH /admin/designs/:id/hide. Takes any design down (library or original) or puts it back.
 * Hidden: out of the gallery, shops and new requests; the owner sees the reason and can't
 * edit or share it. Existing orders keep working. Unhiding restores the earlier status.
 * Conditional updates, so two admins at once can't both apply.
 */
export async function setHidden(admin, id, { hidden, reason }) {
  const design = await Design.findById(id).select('status title').lean();
  if (!design) throw ApiError.notFound('Design not found');

  if (hidden) {
    if (design.status === 'hidden') {
      throw new ApiError(409, 'ALREADY_HIDDEN', 'This design is already hidden');
    }
    const done = await Design.updateOne(
      { _id: id, status: design.status },
      {
        $set: {
          status: 'hidden',
          hidden: { reason, by: admin._id, at: new Date(), previousStatus: design.status },
        },
      },
    );
    if (!done.modifiedCount)
      throw new ApiError(409, 'CHANGED', 'This design just changed. Reload and try again.');
  } else {
    if (design.status !== 'hidden') {
      throw new ApiError(409, 'NOT_HIDDEN', 'This design is not hidden');
    }
    const current = await Design.findById(id).select('hidden').lean();
    const done = await Design.updateOne(
      { _id: id, status: 'hidden' },
      { $set: { status: current.hidden?.previousStatus ?? 'draft' }, $unset: { hidden: 1 } },
    );
    if (!done.modifiedCount)
      throw new ApiError(409, 'CHANGED', 'This design just changed. Reload and try again.');
  }

  const after = await Design.findById(id).select('title slug status hidden owner').lean();
  return {
    id: String(after._id),
    title: after.title,
    slug: after.slug,
    status: after.status,
    original: Boolean(after.owner),
    hidden: after.hidden ? { reason: after.hidden.reason, at: after.hidden.at } : null,
  };
}
