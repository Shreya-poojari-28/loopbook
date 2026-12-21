import { describe, expect, it } from 'vitest';
import { designFormSchema, emptyDesign, formPathFor, toFormValues } from './designForm.js';
import { formatTime, nextRowLabel, parseRows, parseTime, parseYouTubeId } from './patternText.js';

describe('pattern text helpers', () => {
  it('reads and writes video times', () => {
    expect(parseTime('2:14')).toBe(134);
    expect(parseTime('134')).toBe(134);
    expect(parseTime('1:02:14')).toBe(3734);
    expect(parseTime('2:75')).toBeNull();
    expect(parseTime('soon')).toBeNull();
    expect(formatTime(134)).toBe('2:14');
    expect(formatTime(3734)).toBe('1:02:14');
    expect(formatTime(0)).toBe('0:00');
  });

  it('finds the YouTube id in links', () => {
    expect(parseYouTubeId('https://youtu.be/dQw4w9WgXcQ?t=5')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('https://vimeo.com/123')).toBeNull();
  });

  it('numbers the next row', () => {
    expect(nextRowLabel('R3', 4)).toBe('R4');
    expect(nextRowLabel('Rnd 9', 10)).toBe('Rnd 10');
    expect(nextRowLabel('R4-6', 5)).toBe('R7');
    expect(nextRowLabel('', 3)).toBe('R3');
    expect(nextRowLabel('Last', 8)).toBe('R8');
  });

  it('turns pasted lines into rows', () => {
    const text = [
      'R1: 6 sc in magic ring (6)',
      '  ',
      'R2 inc x6 [12 sts]',
      '3. (sc, inc) x6 (18)',
      'Rnd 4-6: sc around',
      'sl st to join',
      '6 sc in each st (36)',
    ].join('\n');
    expect(parseRows(text)).toEqual([
      { label: 'R1', text: '6 sc in magic ring', stitchCount: '6' },
      { label: 'R2', text: 'inc x6', stitchCount: '12' },
      { label: 'R3', text: '(sc, inc) x6', stitchCount: '18' },
      { label: 'Rnd 4-6', text: 'sc around', stitchCount: '' },
      { label: 'Rnd 7', text: 'sl st to join', stitchCount: '' },
      // A bare number without a mark is part of the instructions.
      { label: 'Rnd 8', text: '6 sc in each st', stitchCount: '36' },
    ]);
    expect(parseRows('inc x6', 'R1', 2)).toEqual([
      { label: 'R2', text: 'inc x6', stitchCount: '' },
    ]);
  });
});

const PHOTO = {
  url: 'https://res.cloudinary.com/x/image/upload/v1/loopbook/a.png',
  publicId: 'loopbook/a',
  alt: 'Bear',
};

const filled = (changes = {}) => ({
  ...emptyDesign(),
  title: 'Honey Bear',
  category: '64b000000000000000000001',
  difficulty: 'easy',
  ...changes,
});

const issues = (values) => {
  const result = designFormSchema.safeParse(values);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));
};

describe('design form schema', () => {
  it('builds the API body and drops empty rows', () => {
    const body = designFormSchema.parse(
      filled({
        estimatedHours: '1.5',
        tags: 'Gift, baby, gift, ',
        materials: [
          { item: 'DK cotton', quantity: '60 g' },
          { item: 'Safety eyes', quantity: '' },
          { item: '', quantity: '' },
        ],
        video: {
          youtube: 'https://youtu.be/dQw4w9WgXcQ',
          chapters: [
            { time: '0:00', label: 'Materials' },
            { time: '2:14', label: 'Head' },
          ],
        },
        pattern: {
          abbreviations: [{ code: 'sc', meaning: 'single crochet' }],
          sections: [
            {
              title: 'Head',
              videoTime: '2:14',
              rows: [
                { label: 'R1', text: '6 sc in magic ring', stitchCount: '6' },
                { label: '', text: '', stitchCount: '' },
              ],
            },
            { title: '', videoTime: '', rows: [{ label: '', text: '', stitchCount: '' }] },
          ],
          notes: '',
        },
        credit: { name: '', url: '' },
      }),
    );
    expect(body).toMatchObject({
      title: 'Honey Bear',
      estimatedHours: 1.5,
      tags: ['gift', 'baby'],
      materials: [{ item: 'DK cotton', quantity: '60 g' }, { item: 'Safety eyes' }],
      video: {
        youtube: 'https://youtu.be/dQw4w9WgXcQ',
        chapters: [
          { time: 0, label: 'Materials' },
          { time: 134, label: 'Head' },
        ],
      },
      pattern: {
        sections: [
          {
            title: 'Head',
            videoTime: 134,
            rows: [{ label: 'R1', text: '6 sc in magic ring', stitchCount: 6 }],
          },
        ],
      },
      credit: null,
      status: 'draft',
    });
    expect(body.slug).toBeUndefined();
    expect(body.materials[1].quantity).toBeUndefined();
  });

  it('sends null to remove the video', () => {
    expect(designFormSchema.parse(filled()).video).toBeNull();
  });

  it('asks for what is missing', () => {
    expect(issues(emptyDesign())).toMatchObject({
      title: 'Give the design a title',
      category: 'Choose a category',
      difficulty: 'Choose a difficulty',
    });
    expect(issues(filled({ status: 'published' }))).toEqual({
      images: 'Add at least one photo before publishing',
    });
    expect(issues(filled({ status: 'published', images: [PHOTO] }))).toEqual({});
    expect(issues(filled({ images: [{ ...PHOTO, alt: ' ' }] }))).toHaveProperty('images.0.alt');
  });

  it('checks half-filled rows, times and links', () => {
    const errors = issues(
      filled({
        slug: 'Bad Slug',
        estimatedHours: 'six',
        video: {
          youtube: 'https://vimeo.com/1',
          chapters: [
            { time: '5:00', label: 'Head' },
            { time: '2:00', label: '' },
          ],
        },
        pattern: {
          abbreviations: [{ code: 'sc', meaning: '' }],
          sections: [
            {
              title: '',
              videoTime: 'soon',
              rows: [{ label: '', text: 'inc x6', stitchCount: 'x' }],
            },
          ],
          notes: '',
        },
        credit: { name: '', url: 'not a link' },
      }),
    );
    expect(errors).toEqual({
      slug: 'Lowercase letters, numbers and single hyphens',
      estimatedHours: 'Hours as a number, e.g. 6 or 0.5',
      'video.youtube': 'Paste a YouTube video link',
      'video.chapters.1.time': 'Chapters go in time order',
      'video.chapters.1.label': 'Name the chapter',
      'pattern.abbreviations.0.meaning': 'What does it mean?',
      'pattern.sections.0.title': 'Name this part, e.g. Head',
      'pattern.sections.0.videoTime': 'Use m:ss, e.g. 2:14',
      'pattern.sections.0.rows.0.label': 'Add a label, e.g. R3',
      'pattern.sections.0.rows.0.stitchCount': 'Stitches: a whole number',
      'credit.url': 'Paste a full link starting with https://',
      'credit.name': 'Who should be credited?',
    });
    expect(
      issues(filled({ video: { youtube: '', chapters: [{ time: '0:00', label: 'Start' }] } })),
    ).toEqual({
      'video.youtube': 'Add the video link for these chapters',
    });
  });

  it('loads a stored design into the form and back', () => {
    const stored = {
      id: 'd1',
      title: 'Honey Bear',
      slug: 'honey-bear',
      category: '64b000000000000000000001',
      difficulty: 'easy',
      tags: ['gift', 'baby'],
      images: [PHOTO],
      materials: [{ item: 'DK cotton', quantity: '60 g' }],
      estimatedHours: 6,
      video: { youtubeId: 'dQw4w9WgXcQ', chapters: [{ seconds: 134, label: 'Head' }] },
      pattern: {
        abbreviations: [],
        sections: [
          {
            title: 'Head',
            videoSeconds: 134,
            rows: [{ label: 'R1', text: '6 sc', stitchCount: 6 }],
          },
        ],
        notes: 'Use a marker.',
      },
      terminology: 'UK',
      credit: { name: '@LoopLane' },
      status: 'published',
    };
    const values = toFormValues(stored);
    expect(values).toMatchObject({
      tags: 'gift, baby',
      estimatedHours: '6',
      video: {
        youtube: 'https://youtu.be/dQw4w9WgXcQ',
        chapters: [{ time: '2:14', label: 'Head' }],
      },
      pattern: { sections: [{ title: 'Head', videoTime: '2:14', rows: [{ stitchCount: '6' }] }] },
      credit: { name: '@LoopLane', url: '' },
      status: 'published',
    });
    const body = designFormSchema.parse(values);
    expect(body.video).toEqual({
      youtube: 'https://youtu.be/dQw4w9WgXcQ',
      chapters: [{ time: 134, label: 'Head' }],
    });
    expect(body.pattern.sections[0].videoTime).toBe(134);
    expect(body.slug).toBe('honey-bear');
    expect(body.credit).toEqual({ name: '@LoopLane' });
  });

  it('maps stored names in API errors to form fields', () => {
    expect(formPathFor('video.chapters.2.seconds')).toBe('video.chapters.2.time');
    expect(formPathFor('pattern.sections.1.videoSeconds')).toBe('pattern.sections.1.videoTime');
    expect(formPathFor('slug')).toBe('slug');
  });
});
