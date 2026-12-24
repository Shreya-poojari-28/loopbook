import mongoose from 'mongoose';

import { slugify } from '../utils/slugify.js';

import { jsonOptions } from './plugins/toJSON.js';

const { ObjectId } = mongoose.Schema.Types;

export const DIFFICULTIES = Object.freeze(['beginner', 'easy', 'intermediate', 'advanced']);
export const DESIGN_STATUSES = Object.freeze(['draft', 'published', 'hidden']);
export const VISIBILITIES = Object.freeze(['shop', 'library']);
export const REVIEW_STATES = Object.freeze(['none', 'pending', 'approved', 'rejected']);
export const TERMINOLOGIES = Object.freeze(['US', 'UK']);

export const LIMITS = Object.freeze({
  images: 6,
  tags: 15,
  materials: 40,
  sections: 50,
  rowsPerSection: 500,
  abbreviations: 100,
  chapters: 100,
});

const maxItems = (max, what) => ({
  validator: (list) => list.length <= max,
  message: `At most ${max} ${what}`,
});

// No _id on small sub-documents: they're edited as whole lists.
const sub = (fields) => new mongoose.Schema(fields, { _id: false });

const imageSchema = sub({
  url: { type: String, required: true, trim: true, maxlength: 500 },
  publicId: { type: String, required: true, trim: true, maxlength: 200 },
  // Required for accessibility: the uploader won't let it be empty.
  alt: { type: String, required: true, trim: true, maxlength: 200 },
});

const materialSchema = sub({
  item: { type: String, required: true, trim: true, maxlength: 100 },
  quantity: { type: String, trim: true, maxlength: 60 },
});

const chapterSchema = sub({
  seconds: { type: Number, required: true, min: 0 },
  label: { type: String, required: true, trim: true, maxlength: 80 },
});

const rowSchema = sub({
  label: { type: String, required: true, trim: true, maxlength: 20 }, // "R1", "Rnd 5"
  text: { type: String, required: true, trim: true, maxlength: 500 }, // "6 sc in magic ring"
  stitchCount: { type: Number, min: 0, max: 10000 }, // shown as the expected count
});

const sectionSchema = sub({
  title: { type: String, required: true, trim: true, maxlength: 80 }, // "Head"
  // Where this part starts in the video, for "jump to this section".
  videoSeconds: { type: Number, min: 0 },
  rows: {
    type: [rowSchema],
    default: [],
    validate: maxItems(LIMITS.rowsPerSection, 'rows in a section'),
  },
});

const patternSchema = sub({
  abbreviations: {
    type: [
      sub({
        code: { type: String, required: true, trim: true, maxlength: 20 }, // "sc"
        meaning: { type: String, required: true, trim: true, maxlength: 100 }, // "single crochet"
      }),
    ],
    default: [],
    validate: maxItems(LIMITS.abbreviations, 'abbreviations'),
  },
  sections: {
    type: [sectionSchema],
    default: [],
    validate: maxItems(LIMITS.sections, 'sections'),
  },
  notes: { type: String, trim: true, maxlength: 3000 },
});

const designSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 80,
    },
    description: { type: String, trim: true, maxlength: 5000, default: '' },

    // The first image is the cover.
    images: { type: [imageSchema], default: [], validate: maxItems(LIMITS.images, 'images') },
    category: { type: ObjectId, ref: 'Category', required: true },
    tags: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
      default: [],
      validate: maxItems(LIMITS.tags, 'tags'),
    },
    difficulty: { type: String, enum: DIFFICULTIES, required: true },
    yarnWeight: { type: String, trim: true, maxlength: 40 }, // "DK (3)"
    hookSize: { type: String, trim: true, maxlength: 40 }, // "4.0 mm (G-6)"
    materials: {
      type: [materialSchema],
      default: [],
      validate: maxItems(LIMITS.materials, 'materials'),
    },
    estimatedHours: { type: Number, min: 0, max: 1000 },
    finishedSize: { type: String, trim: true, maxlength: 60 }, // "12 cm tall"

    // Store the YouTube id only; the frontend builds the youtube-nocookie.com embed URL.
    video: {
      type: sub({
        youtubeId: {
          type: String,
          required: true,
          match: [/^[A-Za-z0-9_-]{11}$/, 'Not a YouTube video id'],
        },
        chapters: {
          type: [chapterSchema],
          default: [],
          validate: maxItems(LIMITS.chapters, 'chapters'),
        },
        // Seconds in the video that show the finished item: played on the public design page.
        clip: {
          type: sub({
            start: { type: Number, required: true, min: 0 },
            end: { type: Number, required: true, min: 1 },
          }),
          default: undefined,
        },
      }),
      default: undefined,
    },
    pattern: { type: patternSchema, default: () => ({}) },
    terminology: { type: String, enum: TERMINOLOGIES, default: 'US' },
    // Credit for third-party tutorials (DESIGN §12).
    credit: {
      type: sub({
        name: { type: String, required: true, trim: true, maxlength: 80 },
        url: { type: String, trim: true, maxlength: 500 },
      }),
      default: undefined,
    },

    status: { type: String, enum: DESIGN_STATUSES, default: 'draft' },
    publishedAt: { type: Date },
    stats: {
      views: { type: Number, default: 0, min: 0 },
      requests: { type: Number, default: 0, min: 0 },
      favourites: { type: Number, default: 0, min: 0 },
    },

    createdBy: { type: ObjectId, ref: 'User', required: true },
    // null = library design uploaded by an admin; set = a crocheter's original.
    owner: { type: ObjectId, ref: 'User', default: null },
    // shop = only the owner's shop; library = any crocheter can offer it.
    visibility: {
      type: String,
      enum: VISIBILITIES,
      default() {
        return this.owner ? 'shop' : 'library';
      },
    },
    // Originals shared with the library go through admin review.
    review: { type: String, enum: REVIEW_STATES, default: 'none' },
    reviewReason: { type: String, trim: true, maxlength: 500 },
    reviewedBy: { type: ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    // Set while an admin has taken the design down (status 'hidden').
    hidden: {
      type: new mongoose.Schema(
        {
          reason: { type: String, trim: true, maxlength: 500, required: true },
          by: { type: ObjectId, ref: 'User', required: true },
          at: { type: Date, required: true },
          // Restored on unhide.
          previousStatus: { type: String, enum: ['draft', 'published'], required: true },
        },
        { _id: false },
      ),
      default: undefined,
    },
    // Originals: only the owner sees the video + pattern (default true). Library: false.
    patternPrivate: {
      type: Boolean,
      default() {
        return Boolean(this.owner);
      },
    },
    // Set when made with "Turn into a design" from a delivered custom order.
    fromRequest: { type: ObjectId, ref: 'Request' },
  },
  { timestamps: true, toJSON: jsonOptions() },
);

// ---------- rules that span several fields ----------

designSchema.pre('validate', function checkRules() {
  const invalidate = (path, message) => this.invalidate(path, message);

  if (!this.owner) {
    // Library designs (admin uploads) are always in the library and never reviewed.
    if (this.visibility !== 'library') invalidate('visibility', 'Library designs must be library');
    if (this.review !== 'none') invalidate('review', 'Only originals are reviewed');
  } else if (this.visibility === 'shop' && this.review !== 'none' && this.review !== 'rejected') {
    invalidate('review', 'Shop-only designs are not in review');
  }

  if (this.review === 'rejected' && !this.reviewReason) {
    invalidate('reviewReason', 'Give a reason when rejecting');
  }

  if (this.status === 'published' && this.images.length === 0) {
    invalidate('images', 'Add at least one image before publishing');
  }

  const chapters = this.video?.chapters ?? [];
  for (let i = 1; i < chapters.length; i += 1) {
    if (chapters[i].seconds <= chapters[i - 1].seconds) {
      invalidate(`video.chapters.${i}.seconds`, 'Chapters must be in time order');
      break;
    }
  }

  this.tags = [...new Set(this.tags)];
});

designSchema.pre('save', function stampPublished() {
  if (this.isModified('status') && this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
});

// ---------- indexes ----------

// Gallery search: ?q= matches title first, then tags, then description.
designSchema.index(
  { title: 'text', tags: 'text', description: 'text' },
  { weights: { title: 10, tags: 5, description: 1 }, name: 'design_text' },
);
// Gallery filters (DESIGN §5).
designSchema.index({ category: 1, difficulty: 1, status: 1 });
// Newest first.
designSchema.index({ status: 1, publishedAt: -1 });
// "My designs" for crocheters.
designSchema.index({ owner: 1, status: 1 });
// Admin review queue (only originals waiting).
designSchema.index(
  { review: 1, updatedAt: 1 },
  { partialFilterExpression: { review: 'pending' }, name: 'review_queue' },
);

// One design per custom order ("Turn into a design").
designSchema.index(
  { fromRequest: 1 },
  {
    unique: true,
    partialFilterExpression: { fromRequest: { $type: 'objectId' } },
    name: 'from_request_unique',
  },
);

// ---------- helpers ----------

/**
 * A slug for a title that no other design uses: "honey-bear", then "honey-bear-2", ...
 * Pass `excludeId` when renaming an existing design.
 */
designSchema.statics.uniqueSlug = async function uniqueSlug(title, excludeId) {
  const base = slugify(title, 70) || 'design';
  const taken = new Set(
    (
      await this.find(
        {
          slug: new RegExp(`^${base}(-\\d+)?$`),
          ...(excludeId ? { _id: { $ne: excludeId } } : {}),
        },
        { slug: 1 },
      ).lean()
    ).map((d) => d.slug),
  );
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
  }
};

export const Design = mongoose.models.Design ?? mongoose.model('Design', designSchema);
