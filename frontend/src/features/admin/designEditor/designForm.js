import { z } from 'zod';
import { formatTime, parseTime, parseYouTubeId } from './patternText.js';

/** Same limits as the API (backend models/Design.js), except photos: 3 per design (FE-11). */
export const LIMITS = Object.freeze({
  images: 3,
  tags: 15,
  materials: 40,
  sections: 50,
  rowsPerSection: 500,
  abbreviations: 100,
  chapters: 100,
});

export const DIFFICULTY_OPTIONS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'easy', label: 'Easy' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export const TERMINOLOGY_OPTIONS = [
  { value: 'US', label: 'US terms (sc, hdc, dc)' },
  { value: 'UK', label: 'UK terms (dc, htr, tr)' },
];

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const emptyRow = (label = 'R1') => ({ label, text: '', stitchCount: '' });
export const emptySection = (title = '') => ({ title, videoTime: '', rows: [emptyRow()] });

/** A blank form for a new design. */
export function emptyDesign() {
  return {
    title: '',
    slug: '',
    description: '',
    category: '',
    difficulty: '',
    terminology: 'US',
    yarnWeight: '',
    hookSize: '',
    finishedSize: '',
    estimatedHours: '',
    tags: '',
    images: [],
    materials: [{ item: '', quantity: '' }],
    video: { youtube: '', chapters: [] },
    pattern: { abbreviations: [], sections: [emptySection('')], notes: '' },
    credit: { name: '', url: '' },
    status: 'draft',
  };
}

const str = (value) => (value == null ? '' : String(value));

/** A design from the API (stored shape) → form values. */
export function toFormValues(design) {
  const video = design.video?.youtubeId ? design.video : null;
  return {
    title: str(design.title),
    slug: str(design.slug),
    description: str(design.description),
    category: str(design.category?.id ?? design.category?._id ?? design.category),
    difficulty: str(design.difficulty),
    terminology: design.terminology || 'US',
    yarnWeight: str(design.yarnWeight),
    hookSize: str(design.hookSize),
    finishedSize: str(design.finishedSize),
    estimatedHours: str(design.estimatedHours),
    tags: (design.tags ?? []).join(', '),
    images: (design.images ?? []).map(({ url, publicId, alt }) => ({
      url,
      publicId,
      alt: str(alt),
    })),
    materials: (design.materials ?? []).map(({ item, quantity }) => ({
      item: str(item),
      quantity: str(quantity),
    })),
    video: {
      youtube: video ? `https://youtu.be/${video.youtubeId}` : '',
      chapters: (video?.chapters ?? []).map(({ seconds, label }) => ({
        time: formatTime(seconds),
        label: str(label),
      })),
    },
    pattern: {
      abbreviations: (design.pattern?.abbreviations ?? []).map(({ code, meaning }) => ({
        code: str(code),
        meaning: str(meaning),
      })),
      sections: (design.pattern?.sections ?? []).map((section) => ({
        title: str(section.title),
        videoTime: section.videoSeconds == null ? '' : formatTime(section.videoSeconds),
        rows: (section.rows ?? []).map((row) => ({
          label: str(row.label),
          text: str(row.text),
          stitchCount: str(row.stitchCount),
        })),
      })),
      notes: str(design.pattern?.notes),
    },
    credit: { name: str(design.credit?.name), url: str(design.credit?.url) },
    status: design.status === 'published' ? 'published' : 'draft',
  };
}

// ---------- validation ----------

const blank = (value) => !String(value ?? '').trim();

/**
 * A row counts once it has instructions or a stitch count. The label alone doesn't: new rows
 * come with the next label filled in, so an untouched row is still empty.
 */
export const rowUsed = (row) => !blank(row?.text) || !blank(row?.stitchCount);
const tooLong = (max) => `At most ${max} characters`;
const text = (max) => z.string().trim().max(max, tooLong(max));

const wholeNumber = (label, max) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) <= max), `${label}: a whole number`);

const material = z.object({ item: text(100), quantity: text(60) });
const chapter = z.object({ time: z.string().trim(), label: text(80) });
const abbreviation = z.object({ code: text(20), meaning: text(100) });
const row = z.object({
  label: text(20),
  text: text(500),
  stitchCount: wholeNumber('Stitches', 10000),
});
const section = z.object({
  title: text(80),
  videoTime: z.string().trim(),
  rows: z.array(row).max(LIMITS.rowsPerSection, `At most ${LIMITS.rowsPerSection} rows`),
});
const image = z.object({ url: z.string(), publicId: z.string(), alt: text(200) });

export const splitTags = (value) => [
  ...new Set(
    String(value ?? '')
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
  ),
];

export const fields = z.object({
  title: text(100).min(1, 'Give the design a title'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80, tooLong(80))
    .refine((v) => v === '' || SLUG.test(v), 'Lowercase letters, numbers and single hyphens'),
  description: text(5000),
  category: z.string().min(1, 'Choose a category'),
  difficulty: z.string().min(1, 'Choose a difficulty'),
  terminology: z.enum(['US', 'UK']),
  yarnWeight: text(40),
  hookSize: text(40),
  finishedSize: text(60),
  estimatedHours: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || (/^\d+(\.\d+)?$/.test(v) && Number(v) <= 1000),
      'Hours as a number, e.g. 6 or 0.5',
    ),
  tags: z.string(),
  images: z.array(image).max(LIMITS.images, `At most ${LIMITS.images} photos`),
  materials: z.array(material).max(LIMITS.materials, `At most ${LIMITS.materials} materials`),
  video: z.object({
    youtube: z.string().trim(),
    chapters: z.array(chapter).max(LIMITS.chapters, `At most ${LIMITS.chapters} chapters`),
  }),
  pattern: z.object({
    abbreviations: z
      .array(abbreviation)
      .max(LIMITS.abbreviations, `At most ${LIMITS.abbreviations} abbreviations`),
    sections: z.array(section).max(LIMITS.sections, `At most ${LIMITS.sections} sections`),
    notes: text(3000),
  }),
  credit: z.object({ name: text(80), url: z.string().trim() }),
  status: z.enum(['draft', 'published']),
});

/** Checks that need more than one field (half-filled list rows, video times, publishing). */
export function checkTogether(v, ctx) {
  const issue = (path, message) => ctx.addIssue({ code: 'custom', path, message });

  const tags = splitTags(v.tags);
  if (tags.length > LIMITS.tags) issue(['tags'], `At most ${LIMITS.tags} tags`);
  if (tags.some((t) => t.length > 30)) issue(['tags'], 'Each tag can be at most 30 characters');

  v.images.forEach((img, i) => {
    if (blank(img.alt))
      issue(['images', i, 'alt'], 'Describe the photo for people who can’t see it');
  });
  if (v.status === 'published' && v.images.length === 0) {
    issue(['images'], 'Add at least one photo before publishing');
  }

  v.materials.forEach((m, i) => {
    if (blank(m.item) && !blank(m.quantity)) issue(['materials', i, 'item'], 'What is it?');
  });

  const hasVideo = !blank(v.video.youtube);
  if (hasVideo && !parseYouTubeId(v.video.youtube)) {
    issue(['video', 'youtube'], 'Paste a YouTube video link');
  }
  let lastSeconds = -1;
  v.video.chapters.forEach((c, i) => {
    if (blank(c.time) && blank(c.label)) return;
    const seconds = parseTime(c.time);
    if (seconds === null) issue(['video', 'chapters', i, 'time'], 'Use m:ss, e.g. 2:14');
    else if (seconds <= lastSeconds) {
      issue(['video', 'chapters', i, 'time'], 'Chapters go in time order');
    }
    if (seconds !== null) lastSeconds = Math.max(lastSeconds, seconds);
    if (blank(c.label)) issue(['video', 'chapters', i, 'label'], 'Name the chapter');
  });
  if (!hasVideo && v.video.chapters.some((c) => !blank(c.time) || !blank(c.label))) {
    issue(['video', 'youtube'], 'Add the video link for these chapters');
  }

  v.pattern.abbreviations.forEach((a, i) => {
    if (blank(a.code) && !blank(a.meaning))
      issue(['pattern', 'abbreviations', i, 'code'], 'Add the short form');
    if (!blank(a.code) && blank(a.meaning)) {
      issue(['pattern', 'abbreviations', i, 'meaning'], 'What does it mean?');
    }
  });

  v.pattern.sections.forEach((s, si) => {
    const path = ['pattern', 'sections', si];
    const usedRows = s.rows.filter(rowUsed);
    if (blank(s.title) && usedRows.length) issue([...path, 'title'], 'Name this part, e.g. Head');
    if (!blank(s.videoTime) && parseTime(s.videoTime) === null) {
      issue([...path, 'videoTime'], 'Use m:ss, e.g. 2:14');
    }
    s.rows.forEach((r, ri) => {
      if (!rowUsed(r)) return;
      if (blank(r.label)) issue([...path, 'rows', ri, 'label'], 'Add a label, e.g. R3');
      if (blank(r.text)) issue([...path, 'rows', ri, 'text'], 'Write the instructions');
    });
  });

  const credit = v.credit;
  if (!blank(credit.url)) {
    if (!z.url({ protocol: /^https?$/ }).safeParse(credit.url).success) {
      issue(['credit', 'url'], 'Paste a full link starting with https://');
    }
    if (blank(credit.name)) issue(['credit', 'name'], 'Who should be credited?');
  }
}

const optional = (value) => (value === '' ? undefined : value);

/** Valid form values → the API body for POST / PATCH /designs. Empty list rows are dropped. */
export function toApiBody(v) {
  const youtube = v.video.youtube.trim();
  return {
    title: v.title,
    slug: optional(v.slug),
    description: v.description,
    category: v.category,
    difficulty: v.difficulty,
    terminology: v.terminology,
    yarnWeight: v.yarnWeight,
    hookSize: v.hookSize,
    finishedSize: v.finishedSize,
    estimatedHours: v.estimatedHours === '' ? undefined : Number(v.estimatedHours),
    tags: splitTags(v.tags),
    images: v.images.map(({ url, publicId, alt }) => ({ url, publicId, alt: alt.trim() })),
    materials: v.materials
      .filter((m) => !blank(m.item))
      .map((m) => ({ item: m.item, quantity: optional(m.quantity) })),
    video: youtube
      ? {
          youtube,
          chapters: v.video.chapters
            .filter((c) => !blank(c.time) || !blank(c.label))
            .map((c) => ({ time: parseTime(c.time), label: c.label })),
        }
      : null,
    pattern: {
      abbreviations: v.pattern.abbreviations.filter((a) => !blank(a.code)),
      sections: v.pattern.sections
        .map((s) => ({
          title: s.title,
          videoTime: youtube && s.videoTime ? parseTime(s.videoTime) : undefined,
          rows: s.rows.filter(rowUsed).map((r) => ({
            label: r.label,
            text: r.text,
            stitchCount: r.stitchCount === '' ? undefined : Number(r.stitchCount),
          })),
        }))
        .filter((s) => !blank(s.title)),
      notes: v.pattern.notes,
    },
    credit: blank(v.credit.name) ? null : { name: v.credit.name, url: optional(v.credit.url) },
    status: v.status,
  };
}

/** Form values → API body, with messages under the fields that need fixing. */
export const designFormSchema = fields.superRefine(checkTogether).transform(toApiBody);

/**
 * Where an API error key belongs in the form. The API speaks in stored names in a few
 * places (model checks): video.chapters.1.seconds → video.chapters.1.time.
 */
export function formPathFor(key) {
  return String(key)
    .replace(/^video\.chapters\.(\d+)\.seconds$/, 'video.chapters.$1.time')
    .replace(/\.videoSeconds$/, '.videoTime');
}
