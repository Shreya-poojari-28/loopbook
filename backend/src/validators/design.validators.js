import { z } from 'zod';

import { isLoopbookImage } from '../config/cloudinary.js';
import { DIFFICULTIES, LIMITS, TERMINOLOGIES } from '../models/Design.js';
import { SLUG_PATTERN } from '../utils/slugify.js';
import { parseTimestamp, parseYouTubeId } from '../utils/youtube.js';

import { objectId } from './common.validators.js';

const text = (max, label = 'This') =>
  z.string().trim().max(max, `${label} can be at most ${max} characters`);
const required = (max, label) => text(max, label).min(1, `${label} is required`);
const optionalText = (max, label) => text(max, label).optional();

/** "2:14", "134" or 134 → 134 seconds. */
const timestamp = z.union([z.number(), z.string()]).transform((value, ctx) => {
  const seconds = parseTimestamp(value);
  if (seconds === null) {
    ctx.addIssue({ code: 'custom', message: 'Use seconds or m:ss, e.g. 2:14' });
    return z.NEVER;
  }
  return seconds;
});

const image = z
  .object({
    url: z.string().trim(),
    publicId: z.string().trim(),
    alt: required(200, 'Alt text (describe the photo)'),
  })
  .refine(isLoopbookImage, {
    message: 'Upload images through Loopbook (Cloudinary loopbook/ folder)',
    path: ['url'],
  });

const video = z.object({
  // Any YouTube link or the bare id; only the id is stored.
  youtube: z.string().transform((value, ctx) => {
    const id = parseYouTubeId(value);
    if (!id) {
      ctx.addIssue({ code: 'custom', message: 'Paste a YouTube video link' });
      return z.NEVER;
    }
    return id;
  }),
  chapters: z
    .array(z.object({ time: timestamp, label: required(80, 'Chapter name') }))
    .max(LIMITS.chapters)
    .default([]),
});

const row = z.object({
  label: required(20, 'Row label'),
  text: required(500, 'Row instructions'),
  stitchCount: z.number().int().min(0).max(10000).optional(),
});

const pattern = z.object({
  abbreviations: z
    .array(z.object({ code: required(20, 'Abbreviation'), meaning: required(100, 'Meaning') }))
    .max(LIMITS.abbreviations)
    .default([]),
  sections: z
    .array(
      z.object({
        title: required(80, 'Section title'),
        videoTime: timestamp.optional(), // where this part starts in the video
        rows: z.array(row).max(LIMITS.rowsPerSection).default([]),
      }),
    )
    .max(LIMITS.sections)
    .default([]),
  notes: optionalText(3000, 'Notes'),
});

/** Every field an admin can send. Turned into the model's shape by toDesignFields(). */
export const designFields = {
  title: required(100, 'Title'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80)
    .regex(SLUG_PATTERN, 'Use lowercase letters, numbers and single hyphens'),
  description: text(5000, 'Description'),
  images: z.array(image).max(LIMITS.images, `At most ${LIMITS.images} images`),
  category: objectId,
  tags: z.array(required(30, 'Tag').toLowerCase()).max(LIMITS.tags, `At most ${LIMITS.tags} tags`),
  difficulty: z.enum(DIFFICULTIES, { error: `Choose ${DIFFICULTIES.join(', ')}` }),
  yarnWeight: text(40, 'Yarn weight'),
  hookSize: text(40, 'Hook size'),
  materials: z
    .array(z.object({ item: required(100, 'Material'), quantity: optionalText(60, 'Quantity') }))
    .max(LIMITS.materials),
  estimatedHours: z.number().min(0).max(1000),
  finishedSize: text(60, 'Finished size'),
  video: video.nullable(), // null removes the video
  pattern,
  terminology: z.enum(TERMINOLOGIES),
  credit: z.object({ name: required(80, 'Credit name'), url: z.url().optional() }).nullable(),
  // "hidden" is set by the take-down action (BE-27), not here.
  status: z.enum(['draft', 'published'], { error: 'Choose draft or published' }),
};

export const createDesignSchema = z.object({
  ...designFields,
  slug: designFields.slug.optional(),
  description: designFields.description.default(''),
  images: designFields.images.default([]),
  tags: designFields.tags.default([]),
  yarnWeight: designFields.yarnWeight.optional(),
  hookSize: designFields.hookSize.optional(),
  materials: designFields.materials.default([]),
  estimatedHours: designFields.estimatedHours.optional(),
  finishedSize: designFields.finishedSize.optional(),
  video: designFields.video.optional(),
  pattern: designFields.pattern.default({ abbreviations: [], sections: [] }),
  terminology: designFields.terminology.default('US'),
  credit: designFields.credit.optional(),
  status: designFields.status.default('draft'),
});

export const updateDesignSchema = z
  .object(designFields)
  .partial()
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'Send at least one field to change',
  });

/** API shape → model shape (video.youtube → youtubeId, time → seconds). */
export function toDesignFields(body) {
  const out = { ...body };
  if (body.video) {
    out.video = {
      youtubeId: body.video.youtube,
      chapters: body.video.chapters.map(({ time, label }) => ({ seconds: time, label })),
    };
  }
  if (body.pattern) {
    out.pattern = {
      ...body.pattern,
      sections: body.pattern.sections.map(({ videoTime, ...section }) => ({
        ...section,
        ...(videoTime !== undefined ? { videoSeconds: videoTime } : {}),
      })),
    };
  }
  return out;
}

// ---------- public gallery ----------

export const DESIGN_SORTS = Object.freeze(['relevance', 'newest', 'popular', 'title']);
export const PAGE_SIZE = Object.freeze({ default: 12, max: 48 });

/** ?difficulty=easy,beginner or ?difficulty=easy&difficulty=beginner → ['easy', 'beginner'] */
const listOf = (item) =>
  z
    .union([z.string(), z.array(z.string())])
    .transform((value) =>
      [value]
        .flat()
        .flatMap((part) => part.split(','))
        .map((part) => part.trim().toLowerCase())
        .filter(Boolean),
    )
    .pipe(z.array(item).max(10));

const emptyToUndefined = (value) => (value === '' ? undefined : value);

export const listDesignsQuery = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(100, 'Search is too long').optional()),
  category: z.preprocess(
    emptyToUndefined,
    z.string().trim().toLowerCase().regex(SLUG_PATTERN, 'Unknown category').optional(),
  ),
  difficulty: listOf(z.enum(DIFFICULTIES, { error: `Use ${DIFFICULTIES.join(', ')}` })).optional(),
  tag: z.preprocess(emptyToUndefined, z.string().trim().toLowerCase().max(30).optional()),
  maxHours: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(1000).optional()),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(DESIGN_SORTS, { error: `Sort by ${DESIGN_SORTS.join(', ')}` }).optional(),
  ),
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1000).default(1)),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(PAGE_SIZE.max).default(PAGE_SIZE.default),
  ),
});

export const slugParams = z.object({
  slug: z.string().toLowerCase().max(80).regex(SLUG_PATTERN, 'Invalid design link'),
});

// ---------- crocheters' original designs ----------

/** Price and delivery live on the shop offering; patternPrivate on the design. */
const shopFields = {
  price: z
    .number({ error: (issue) => (issue.input === undefined ? 'Enter a price' : 'Enter a number') })
    .int('Use whole rupees')
    .min(0, "Price can't be negative")
    .max(1_000_000, 'Price is too high'),
  deliveryDays: z
    .number({
      error: (issue) => (issue.input === undefined ? 'Enter delivery days' : 'Enter a number'),
    })
    .int('Use whole days')
    .min(1, 'At least 1 day')
    .max(365, 'At most 365 days'),
  // Only the owner sees the video + pattern. Library designs always share them.
  patternPrivate: z.boolean({ error: 'Choose true or false' }),
};

/** POST /designs/mine. Crocheters can't pick a slug; it comes from the title. Live by default. */
export const createOriginalSchema = createDesignSchema.omit({ slug: true }).extend({
  ...shopFields,
  status: designFields.status.default('published'),
  patternPrivate: shopFields.patternPrivate.default(true),
});

/** PATCH /designs/mine/:id */
export const updateOriginalSchema = z
  .object(designFields)
  .omit({ slug: true })
  .extend(shopFields)
  .partial()
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'Send at least one field to change',
  });
