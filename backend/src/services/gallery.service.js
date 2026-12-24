import { Category } from '../models/Category.js';
import { Design } from '../models/Design.js';
import { ApiError } from '../utils/ApiError.js';

/** Designs everyone can find in the gallery: published library designs and approved originals. */
export const GALLERY_FILTER = Object.freeze({
  status: 'published',
  visibility: 'library',
  review: { $in: ['none', 'approved'] },
});

const SORTS = {
  relevance: { score: { $meta: 'textScore' }, publishedAt: -1, _id: -1 },
  newest: { publishedAt: -1, _id: -1 },
  popular: { 'stats.requests': -1, 'stats.views': -1, _id: -1 },
  title: { title: 1, _id: 1 },
};

const CARD_FIELDS = {
  title: 1,
  slug: 1,
  images: { $slice: 1 },
  category: 1,
  difficulty: 1,
  estimatedHours: 1,
  tags: 1,
  owner: 1,
  publishedAt: 1,
};

const categoryOut = (c) => (c ? { id: String(c._id), name: c.name, slug: c.slug } : null);
const ownerOut = (o) => (o ? { id: String(o._id), name: o.name } : null);

/** What a gallery card needs; the cover is the first image. */
export function toCard(d) {
  return {
    id: String(d._id),
    slug: d.slug,
    title: d.title,
    cover: d.images?.[0] ?? null,
    category: categoryOut(d.category),
    difficulty: d.difficulty,
    estimatedHours: d.estimatedHours ?? null,
    tags: d.tags ?? [],
    original: ownerOut(d.owner), // "Original by Priya"; null for library designs
    publishedAt: d.publishedAt ?? null,
  };
}

/**
 * GET /designs. Search, filters and pages over the gallery.
 * sort defaults to relevance when searching, otherwise newest.
 */
export async function listDesigns({ q, category, difficulty, tag, maxHours, sort, page, limit }) {
  const order = sort === 'relevance' && !q ? 'newest' : (sort ?? (q ? 'relevance' : 'newest'));
  const filter = { ...GALLERY_FILTER };
  const empty = { items: [], meta: { page, limit, total: 0, pages: 0, sort: order } };

  if (category) {
    const found = await Category.findOne({ slug: category }).select('_id').lean();
    if (!found) return empty;
    filter.category = found._id;
  }
  if (difficulty?.length) filter.difficulty = { $in: difficulty };
  if (tag) filter.tags = tag;
  if (maxHours !== undefined) filter.estimatedHours = { $lte: maxHours };
  if (q) filter.$text = { $search: q };

  const projection =
    order === 'relevance' ? { ...CARD_FIELDS, score: { $meta: 'textScore' } } : CARD_FIELDS;

  const [docs, total] = await Promise.all([
    Design.find(filter, projection)
      .sort(SORTS[order])
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('category', 'name slug')
      .populate('owner', 'name')
      .lean(),
    Design.countDocuments(filter),
  ]);

  return {
    items: docs.map(toCard),
    meta: { page, limit, total, pages: Math.ceil(total / limit), sort: order },
  };
}

/**
 * GET /designs/:slug. The design page: everything but the video and pattern
 * (those are the make kit), plus a short preview of what the kit holds and, for library
 * designs that have one, the part of the video that shows the finished item.
 * Drafts and hidden designs are shown only to admins and the owner; for everyone
 * else they look exactly like a missing design.
 */
export async function getDesignPage(slug, viewer) {
  const design = await Design.findOne({ slug })
    .select('-createdBy -reviewReason -reviewedBy -reviewedAt -fromRequest -hidden -__v')
    .populate('category', 'name slug')
    .populate('owner', 'name')
    .lean();

  const isOwner = viewer && design?.owner && String(design.owner._id) === String(viewer._id);
  const isAdmin = viewer?.role === 'admin';
  if (!design || (design.status !== 'published' && !isOwner && !isAdmin)) {
    throw ApiError.notFound('Design not found');
  }

  if (design.status === 'published' && !isOwner && !isAdmin) {
    // Counted in the background: a failed count must not fail the page.
    Design.updateOne({ _id: design._id }, { $inc: { 'stats.views': 1 } }).catch((err) =>
      console.error(`[designs] view count failed: ${err.message}`),
    );
  }

  const { _id, pattern, video, owner, category, review, ...rest } = design;
  const sections = pattern?.sections ?? [];
  const clip = !owner && video?.clip; // an original's video stays in its make kit
  return {
    id: String(_id),
    ...rest,
    clip: clip ? { youtubeId: video.youtubeId, start: clip.start, end: clip.end } : null,
    category: categoryOut(category),
    original: ownerOut(owner),
    ...(isOwner || isAdmin ? { review } : {}),
    kit: {
      hasVideo: Boolean(video?.youtubeId),
      chapters: video?.chapters?.length ?? 0,
      sections: sections.map((s) => s.title),
      rows: sections.reduce((n, s) => n + (s.rows?.length ?? 0), 0),
      abbreviations: pattern?.abbreviations?.length ?? 0,
      private: Boolean(design.patternPrivate), // only the owner gets the kit
    },
  };
}

/**
 * GET /designs/:slug/kit. Everything needed to make the design: video with chapters,
 * full pattern, materials, hook and yarn.
 * - Same visibility as the design page: drafts and hidden designs only for admin / owner.
 * - patternPrivate (originals by default): only the owner and admins (who review them).
 *   Others get 403 PATTERN_PRIVATE, since the design page itself is public.
 * Not counted as a view.
 */
export async function getMakeKit(slug, viewer) {
  const design = await Design.findOne({ slug })
    .select(
      'title slug images difficulty terminology yarnWeight hookSize materials estimatedHours ' +
        'finishedSize credit video pattern status owner patternPrivate updatedAt',
    )
    .populate('owner', 'name')
    .lean();

  const isOwner = viewer && design?.owner && String(design.owner._id) === String(viewer._id);
  const isAdmin = viewer?.role === 'admin';
  if (!design || (design.status !== 'published' && !isOwner && !isAdmin)) {
    throw ApiError.notFound('Design not found');
  }
  if (design.patternPrivate && !isOwner && !isAdmin) {
    throw new ApiError(403, 'PATTERN_PRIVATE', 'The maker keeps this pattern private');
  }

  const { _id, owner, images, video, pattern, status, patternPrivate, ...rest } = design;
  return {
    id: String(_id),
    ...rest,
    cover: images?.[0] ?? null,
    original: ownerOut(owner),
    // The frontend builds the youtube-nocookie.com embed from the id.
    video: video?.youtubeId ? { youtubeId: video.youtubeId, chapters: video.chapters ?? [] } : null,
    pattern: {
      abbreviations: pattern?.abbreviations ?? [],
      sections: pattern?.sections ?? [],
      notes: pattern?.notes ?? '',
    },
    ...(isOwner || isAdmin ? { status, patternPrivate } : {}),
  };
}
