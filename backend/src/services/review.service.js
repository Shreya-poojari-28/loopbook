import { CrocheterProfile } from '../models/CrocheterProfile.js';
import { Design } from '../models/Design.js';
import { ApiError } from '../utils/ApiError.js';

import { toCard } from './gallery.service.js';

const QUEUE_FIELDS =
  'title slug images category difficulty estimatedHours tags owner publishedAt description ' +
  'video.youtubeId pattern.sections.title review reviewReason reviewedAt updatedAt';

/**
 * GET /admin/reviews. Originals shared with the library. Default: the pending queue,
 * oldest first (first come, first served). ?review=approved|rejected shows recent decisions.
 */
export async function listReviews({ review, page, limit }) {
  // A design an admin has hidden waits outside the queue until it is unhidden.
  const filter = { owner: { $ne: null }, review, status: { $ne: 'hidden' } };
  const sort = review === 'pending' ? { updatedAt: 1, _id: 1 } : { reviewedAt: -1, _id: -1 };

  const [designs, total] = await Promise.all([
    Design.find(filter)
      .select(QUEUE_FIELDS)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('category', 'name slug')
      .populate('owner', 'name email')
      .populate('reviewedBy', 'name')
      .lean(),
    Design.countDocuments(filter),
  ]);
  const handles = new Map(
    (
      await CrocheterProfile.find({ user: { $in: designs.map((d) => d.owner?._id) } })
        .select('user handle')
        .lean()
    ).map((p) => [String(p.user), p.handle]),
  );

  return {
    items: designs.map((d) => ({
      ...toCard(d),
      description: d.description ?? '',
      hasVideo: Boolean(d.video?.youtubeId),
      sections: (d.pattern?.sections ?? []).map((s) => s.title),
      owner: d.owner
        ? {
            id: String(d.owner._id),
            name: d.owner.name,
            email: d.owner.email,
            handle: handles.get(String(d.owner._id)) ?? null,
          }
        : null,
      review: d.review,
      submittedAt: d.updatedAt,
      reviewReason: d.reviewReason ?? null,
      reviewedAt: d.reviewedAt ?? null,
      reviewedBy: d.reviewedBy ? { id: String(d.reviewedBy._id), name: d.reviewedBy.name } : null,
    })),
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

/**
 * PATCH /admin/reviews/:id. Approve: the design joins the library (gallery, other shops can
 * offer it, pattern visible), still credited to its maker. Reject: back to shop-only, with
 * the reason shown to the maker. Applies only while it's still pending.
 */
export async function decideReview(admin, id, { decision, reason }) {
  const approve = decision === 'approve';
  const set = approve
    ? { review: 'approved', visibility: 'library', patternPrivate: false }
    : { review: 'rejected', visibility: 'shop', reviewReason: reason };
  const update = {
    $set: { ...set, reviewedBy: admin._id, reviewedAt: new Date() },
    ...(approve ? { $unset: { reviewReason: 1 } } : {}),
  };

  const design = await Design.findOneAndUpdate(
    { _id: id, owner: { $ne: null }, review: 'pending', status: { $ne: 'hidden' } },
    update,
    { returnDocument: 'after', runValidators: true },
  )
    .select('title slug review visibility patternPrivate reviewReason reviewedAt status')
    .lean();

  if (!design) {
    const current = await Design.findOne({ _id: id, owner: { $ne: null } })
      .select('review status')
      .lean();
    if (!current) throw ApiError.notFound('Design not found');
    throw new ApiError(
      409,
      'NOT_PENDING',
      current.status === 'hidden'
        ? 'This design is hidden. Unhide it before reviewing it.'
        : current.review === 'none'
          ? 'This design is not shared with the library'
          : `This design was already ${current.review}`,
    );
  }
  return {
    id: String(design._id),
    title: design.title,
    slug: design.slug,
    review: design.review,
    visibility: design.visibility,
    patternPrivate: design.patternPrivate,
    reviewReason: design.reviewReason ?? null,
    reviewedAt: design.reviewedAt,
  };
}
