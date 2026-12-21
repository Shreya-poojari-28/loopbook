/**
 * Sample content for `npm run seed`. All patterns are written for Loopbook (US terms).
 * Slugs are fixed: the seed finds its own records by them and never touches anything else.
 */

export const SEED_CATEGORIES = [
  { name: 'Amigurumi', slug: 'amigurumi', order: 1 },
  { name: 'Bags', slug: 'bags', order: 2 },
  { name: 'Tops', slug: 'tops', order: 3 },
  { name: 'Blankets', slug: 'blankets', order: 4 },
  { name: 'Accessories', slug: 'accessories', order: 5 },
  { name: 'Home decor', slug: 'home-decor', order: 6 },
];

const ABBR = {
  MR: 'magic ring',
  ch: 'chain',
  'sl st': 'slip stitch',
  sc: 'single crochet',
  hdc: 'half double crochet',
  dc: 'double crochet',
  inc: '2 sc in the same stitch',
  dec: 'single crochet 2 together (invisible decrease)',
  BLO: 'back loop only',
  sp: 'space',
  st: 'stitch',
  rep: 'repeat',
};
const abbr = (...codes) => codes.map((code) => ({ code, meaning: ABBR[code] }));
const r = (label, text, stitchCount) => ({ label, text, ...(stitchCount ? { stitchCount } : {}) });

/** A round-based ball shape used by several amigurumi: 6 → max → 6. */
function sphere(max, straightRounds, startAt = 1) {
  const rows = [r(`R${startAt}`, '6 sc in MR', 6)];
  let n = startAt + 1;
  for (let count = 12; count <= max; count += 6) {
    const between = count / 6 - 2;
    rows.push(
      r(
        `R${n++}`,
        between ? `(${between === 1 ? 'sc' : `${between} sc`}, inc) x6` : 'inc x6',
        count,
      ),
    );
  }
  rows.push(
    r(`R${n}-R${n + straightRounds - 1}`, `sc in each st around (${straightRounds} rounds)`, max),
  );
  n += straightRounds;
  for (let count = max - 6; count >= 6; count -= 6) {
    const between = count / 6 - 1;
    rows.push(
      r(
        `R${n++}`,
        between ? `(${between === 1 ? 'sc' : `${between} sc`}, dec) x6` : 'dec x6',
        count,
      ),
    );
  }
  return rows;
}

/** Library designs: uploaded by the Loopbook team (owner null). */
export const SEED_DESIGNS = [
  {
    slug: 'mini-amigurumi-ball',
    title: 'Mini Amigurumi Ball',
    category: 'amigurumi',
    difficulty: 'beginner',
    art: { bg: '#FDE7C8', fg: '#F28C38', shape: 'ball' },
    description:
      'The first thing to make when learning amigurumi: a small stuffed ball worked in a spiral. It teaches the magic ring, increases and invisible decreases, the three moves behind almost every toy.',
    tags: ['beginner', 'ball', 'practice', 'baby toy'],
    yarnWeight: 'DK (3)',
    hookSize: '3.0 mm (C-2/D-3)',
    estimatedHours: 1,
    finishedSize: '6 cm across',
    materials: [
      { item: 'Cotton DK yarn', quantity: '15 g' },
      { item: 'Polyester fibrefill', quantity: 'a handful' },
      { item: 'Stitch marker' },
      { item: 'Tapestry needle' },
    ],
    pattern: {
      abbreviations: abbr('MR', 'sc', 'inc', 'dec', 'st'),
      sections: [
        { title: 'Ball', rows: sphere(24, 4) },
        {
          title: 'Finishing',
          rows: [
            r('1', 'Stuff firmly before the last round, adding more as the hole closes'),
            r(
              '2',
              'Fasten off, thread the tail through the front loops of the last 6 sts and pull closed',
            ),
            r('3', 'Push the needle through the ball and trim the tail so it hides inside'),
          ],
        },
      ],
      notes: 'Work in a continuous spiral; move the stitch marker up at the start of each round.',
    },
  },
  {
    slug: 'classic-granny-square',
    title: 'Classic Granny Square',
    category: 'blankets',
    difficulty: 'beginner',
    art: { bg: '#E3F1E8', fg: '#3E8E63', shape: 'square' },
    description:
      'The timeless square of clusters and corner spaces. Make one for a coaster or join dozens into a blanket, bag or cardigan. Change colour every round for the classic look.',
    tags: ['granny square', 'colourwork', 'blanket', 'scrap yarn'],
    yarnWeight: 'Worsted (4)',
    hookSize: '5.0 mm (H-8)',
    estimatedHours: 1,
    finishedSize: '12 cm square',
    materials: [
      { item: 'Acrylic worsted yarn', quantity: '4 colours, 10 g each' },
      { item: 'Tapestry needle' },
    ],
    pattern: {
      abbreviations: abbr('ch', 'sl st', 'dc', 'sp', 'rep'),
      sections: [
        {
          title: 'Square',
          rows: [
            r('Start', 'Ch 4, sl st into the first ch to form a ring'),
            r(
              'Rnd 1',
              'Ch 3 (counts as dc), 2 dc in ring, ch 2, (3 dc in ring, ch 2) x3, sl st to top of ch-3',
              12,
            ),
            r(
              'Rnd 2',
              'Sl st to the corner ch-2 sp. (Ch 3, 2 dc, ch 2, 3 dc) in the same sp, ch 1, *(3 dc, ch 2, 3 dc) in next corner sp, ch 1*, rep from * x2, sl st to top of ch-3',
              24,
            ),
            r(
              'Rnd 3',
              'Sl st to corner sp. Corner as Rnd 2, ch 1, 3 dc in next ch-1 sp, ch 1, *corner, ch 1, 3 dc in ch-1 sp, ch 1*, rep x2, sl st to join',
              36,
            ),
            r('Rnd 4', 'As Rnd 3, working 3 dc in every ch-1 sp along each side', 48),
          ],
        },
        {
          title: 'Finishing',
          rows: [r('1', 'Fasten off and weave in all ends on the back, through the dc posts')],
        },
      ],
      notes:
        'To change colour, fasten off and join the new colour with a sl st in any corner space.',
    },
  },
  {
    slug: 'everyday-market-tote',
    title: 'Everyday Market Tote',
    category: 'bags',
    difficulty: 'easy',
    art: { bg: '#F3E9DC', fg: '#A0673A', shape: 'bag' },
    description:
      'A stretchy mesh tote that folds into a pocket and holds a full load of vegetables. Worked in the round from a solid base, with sturdy single crochet handles.',
    tags: ['tote', 'market bag', 'mesh', 'cotton', 'eco'],
    yarnWeight: 'Worsted (4) cotton',
    hookSize: '5.0 mm (H-8)',
    estimatedHours: 8,
    finishedSize: '35 x 38 cm (unstretched)',
    materials: [
      { item: '100% cotton worsted yarn', quantity: '150 g' },
      { item: 'Stitch marker' },
      { item: 'Tapestry needle' },
    ],
    pattern: {
      abbreviations: abbr('ch', 'sl st', 'sc', 'dc', 'sp', 'st', 'rep'),
      sections: [
        {
          title: 'Base',
          rows: [
            r('Start', 'Ch 31'),
            r(
              'Rnd 1',
              'Sc in 2nd ch from hook and in next 28 ch, 3 sc in last ch; working on the other side of the chain, sc in next 28 ch, 2 sc in last ch, sl st to first sc',
              62,
            ),
            r(
              'Rnd 2',
              'Ch 1, sc around, working 3 sc in each of the 2 sts at each end, sl st to join',
              70,
            ),
            r('Rnd 3-4', 'Ch 1, sc in each st around, sl st to join', 70),
          ],
        },
        {
          title: 'Mesh body',
          rows: [
            r(
              'Rnd 5',
              'Ch 5 (counts as dc + ch 2), skip 1 st, *dc in next st, ch 2, skip 1 st*, rep around, sl st to 3rd ch of ch-5',
              35,
            ),
            r(
              'Rnd 6-25',
              'Sl st into the next ch-2 sp, ch 5, *dc in next ch-2 sp, ch 2*, rep around, sl st to join',
            ),
            r('Rnd 26', 'Ch 1, 2 sc in each ch-2 sp around, sl st to join', 70),
            r('Rnd 27-28', 'Ch 1, sc in each st around, sl st to join', 70),
          ],
        },
        {
          title: 'Handles',
          rows: [
            r(
              'Rnd 29',
              'Ch 1, sc in 10 sts, ch 40, skip 25 sts, sc in 10 sts, ch 40, skip 25 sts, sl st to join',
            ),
            r('Rnd 30-32', 'Ch 1, sc in each st and each ch around, sl st to join', 100),
            r('Finish', 'Fasten off and weave in ends'),
          ],
        },
      ],
      notes: 'Cotton has little stretch; keep the handle rounds a little tight so they do not sag.',
    },
  },
  {
    slug: 'ribbed-winter-beanie',
    title: 'Ribbed Winter Beanie',
    category: 'accessories',
    difficulty: 'easy',
    art: { bg: '#E4E8F7', fg: '#4A5BB5', shape: 'hat' },
    description:
      'A knit-look ribbed hat made flat in rows of back-loop half double crochet, then seamed and gathered. Easy to resize: add rows for a bigger head.',
    tags: ['beanie', 'hat', 'ribbing', 'winter', 'unisex'],
    yarnWeight: 'Chunky (5)',
    hookSize: '6.0 mm (J-10)',
    estimatedHours: 4,
    finishedSize: 'Adult, 52-56 cm head',
    materials: [
      { item: 'Chunky acrylic or wool-blend yarn', quantity: '120 g' },
      { item: 'Tapestry needle' },
      { item: 'Faux fur pompom (optional)' },
    ],
    pattern: {
      abbreviations: abbr('ch', 'sl st', 'hdc', 'BLO', 'st'),
      sections: [
        {
          title: 'Ribbed panel',
          rows: [
            r('Start', 'Ch 31'),
            r('Row 1', 'Hdc in 3rd ch from hook and in each ch across, ch 1, turn', 29),
            r('Row 2-50', 'Hdc in BLO of each st across, ch 1, turn', 29),
          ],
        },
        {
          title: 'Making up',
          rows: [
            r(
              '1',
              'Fold the panel so the first and last rows meet; sl st them together through both layers',
            ),
            r(
              '2',
              'Thread a long tail through the ends of the rows along the top edge, pull tight and knot',
            ),
            r('3', 'Turn right side out, fold up the brim and sew on the pompom'),
          ],
        },
      ],
      notes:
        'The panel should wrap snugly around the head when slightly stretched. Add or remove rows in pairs.',
    },
  },
  {
    slug: 'little-bee-amigurumi',
    title: 'Little Bee Amigurumi',
    category: 'amigurumi',
    difficulty: 'easy',
    art: { bg: '#FFF4C2', fg: '#2B2B2B', accent: '#F5C518', shape: 'bee' },
    description:
      'A round, striped bee with tiny wings. Colour changes every two rounds make the stripes; the wings are crocheted flat and sewn on.',
    tags: ['bee', 'insect', 'stripes', 'gift', 'baby toy'],
    yarnWeight: 'DK (3)',
    hookSize: '2.5 mm (B-1/C-2)',
    estimatedHours: 3,
    finishedSize: '8 cm long',
    materials: [
      { item: 'Cotton DK yarn: yellow, black, white', quantity: '15 g, 10 g, 5 g' },
      { item: 'Safety eyes', quantity: '2 x 6 mm' },
      { item: 'Polyester fibrefill' },
      { item: 'Stitch marker' },
    ],
    pattern: {
      abbreviations: abbr('MR', 'ch', 'sl st', 'sc', 'hdc', 'inc', 'dec', 'st'),
      sections: [
        {
          title: 'Body',
          rows: [
            r('R1', 'Yellow: 6 sc in MR', 6),
            r('R2', 'inc x6', 12),
            r('R3', '(sc, inc) x6', 18),
            r('R4', '(2 sc, inc) x6', 24),
            r('R5-R6', 'Sc around', 24),
            r('R7-R8', 'Black: sc around', 24),
            r('R9-R10', 'Yellow: sc around. Place safety eyes between R5 and R6, 6 sts apart', 24),
            r('R11-R12', 'Black: sc around', 24),
            r('R13', 'Yellow: (2 sc, dec) x6', 18),
            r('R14', '(sc, dec) x6. Stuff firmly', 12),
            r('R15', 'Black: dec x6, fasten off and close', 6),
          ],
        },
        {
          title: 'Wings (make 2)',
          rows: [
            r('R1', 'White: 6 sc in MR', 6),
            r('R2', 'inc x6', 12),
            r('R3', '(hdc, 2 hdc in next st) x6, sl st to join, leave a tail for sewing', 18),
          ],
        },
        {
          title: 'Finishing',
          rows: [r('1', 'Sew the wings on top of the body over R9-R10, slightly apart')],
        },
      ],
      notes: 'Carry the unused colour up the inside rather than cutting it.',
    },
  },
  {
    slug: 'daisy-coaster',
    title: 'Daisy Coaster',
    category: 'home-decor',
    difficulty: 'beginner',
    art: { bg: '#FFF7E6', fg: '#FFFFFF', accent: '#F2B705', shape: 'daisy' },
    description:
      'A quick flower coaster with a yellow centre and chained petals. Makes a sweet set of six for a housewarming gift.',
    tags: ['coaster', 'flower', 'daisy', 'quick', 'gift'],
    yarnWeight: 'Worsted (4) cotton',
    hookSize: '4.0 mm (G-6)',
    estimatedHours: 0.5,
    finishedSize: '11 cm across',
    materials: [
      { item: 'Cotton worsted yarn: yellow and white', quantity: '5 g and 10 g' },
      { item: 'Tapestry needle' },
    ],
    pattern: {
      abbreviations: abbr('MR', 'ch', 'sl st', 'sc', 'hdc', 'dc', 'st'),
      sections: [
        {
          title: 'Centre',
          rows: [
            r('Rnd 1', 'Yellow: ch 1, 6 sc in MR, sl st to first sc', 6),
            r('Rnd 2', 'Ch 1, 2 sc in each st, sl st to join', 12),
            r('Rnd 3', 'Ch 1, (sc, 2 sc in next st) x6, sl st to join. Fasten off', 18),
          ],
        },
        {
          title: 'Petals',
          rows: [
            r(
              'Rnd 4',
              'Join white in any st. *Ch 9, sc in 2nd ch from hook, hdc in next ch, dc in next 5 ch, hdc in last ch, skip 1 st, sl st in next st*, rep x9 (9 petals)',
            ),
            r(
              'Finish',
              'Fasten off and weave in ends; block flat with a warm iron through a cloth',
            ),
          ],
        },
      ],
    },
  },
  {
    slug: 'sunny-granny-crop-top',
    title: 'Sunny Granny Crop Top',
    category: 'tops',
    difficulty: 'intermediate',
    art: { bg: '#FCE1E4', fg: '#E0607E', shape: 'top' },
    description:
      'A summer crop top made from two large granny-stitch panels joined at the sides, with tie straps. Sized by measuring around your chest: keep going until each panel is half that width.',
    tags: ['top', 'summer', 'granny stitch', 'festival', 'wearable'],
    yarnWeight: 'DK (3) cotton',
    hookSize: '4.0 mm (G-6)',
    estimatedHours: 10,
    finishedSize: 'Made to measure (S-L)',
    materials: [
      { item: 'Cotton DK yarn', quantity: '150-200 g' },
      { item: 'Measuring tape' },
      { item: 'Tapestry needle' },
    ],
    pattern: {
      abbreviations: abbr('ch', 'sl st', 'sc', 'dc', 'sp', 'st', 'rep'),
      sections: [
        {
          title: 'Panels (make 2)',
          rows: [
            r('Start', 'Ch a multiple of 3, plus 2, to half your chest measurement minus 2 cm'),
            r(
              'Row 1',
              'Dc in 4th ch from hook, dc in next ch, *skip 1 ch, 3 dc in next ch*, rep to last ch, dc in last ch, ch 3, turn',
            ),
            r(
              'Row 2',
              '*3 dc in the sp between the next two 3-dc groups*, rep across, dc in top of turning ch, ch 3, turn',
            ),
            r(
              'Row 3+',
              'Rep Row 2 until the panel reaches from under your arm to just above your belly button (about 18-22 cm)',
            ),
            r('Edge', 'Ch 1, sc evenly along the top edge. Fasten off'),
          ],
        },
        {
          title: 'Joining and straps',
          rows: [
            r('1', 'Place panels right sides together and sc the side seams, leaving the top open'),
            r(
              '2',
              'Straps (make 4): join yarn at a top corner, ch 60, sc in 2nd ch from hook and back along the chain, sl st to the panel',
            ),
            r('3', 'Add a strap at each top corner, try on, and tie at the shoulders'),
          ],
        },
      ],
      notes:
        'Measure gauge first: 4 granny groups and 8 rows = 10 cm. Wash and block the panels before joining.',
    },
  },
  {
    slug: 'moss-stitch-baby-blanket',
    title: 'Moss Stitch Baby Blanket',
    category: 'blankets',
    difficulty: 'easy',
    art: { bg: '#E6F4F7', fg: '#5BA4B4', shape: 'blanket' },
    description:
      'A soft, dense blanket in moss (linen) stitch: just single crochet and chains, repeated. It looks woven, lies flat and has no holes for little fingers.',
    tags: ['blanket', 'baby', 'moss stitch', 'linen stitch', 'gift'],
    yarnWeight: 'DK (3)',
    hookSize: '4.5 mm (7)',
    estimatedHours: 20,
    finishedSize: '75 x 90 cm',
    materials: [{ item: 'Soft baby DK yarn', quantity: '450 g' }, { item: 'Tapestry needle' }],
    pattern: {
      abbreviations: abbr('ch', 'sc', 'sp', 'st', 'rep'),
      sections: [
        {
          title: 'Blanket',
          rows: [
            r('Start', 'Ch 150 (any even number)'),
            r(
              'Row 1',
              'Sc in 4th ch from hook, *ch 1, skip 1 ch, sc in next ch*, rep to end, turn',
            ),
            r(
              'Row 2',
              'Ch 2, sc in first ch-1 sp, *ch 1, sc in next ch-1 sp*, rep, ending with sc in the turning-ch sp, turn',
            ),
            r('Row 3+', 'Rep Row 2 until the blanket is 85 cm long'),
          ],
        },
        {
          title: 'Border',
          rows: [
            r('Rnd 1', 'Sc evenly around all four sides, working 3 sc in each corner'),
            r('Rnd 2-3', 'Sc in each st around, 3 sc in each corner st. Fasten off'),
          ],
        },
      ],
      notes:
        'Change colour every 10 rows for stripes. Always work into the chain spaces, never the stitches.',
    },
  },
];

/** The demo crocheter's own designs (shown with "Original by Meera"). */
export const SEED_ORIGINALS = [
  {
    slug: 'mango-bunny',
    title: 'Mango Bunny',
    category: 'amigurumi',
    difficulty: 'intermediate',
    art: { bg: '#FFF0D6', fg: '#F4A340', accent: '#6BA368', shape: 'bunny' },
    description:
      "Meera's best seller: a sleepy bunny hugging a little mango. Shop-only original; the pattern stays private.",
    tags: ['bunny', 'mango', 'summer', 'gift'],
    yarnWeight: 'DK (3)',
    hookSize: '2.5 mm (B-1/C-2)',
    estimatedHours: 6,
    finishedSize: '14 cm tall',
    materials: [
      { item: 'Cotton DK yarn: cream, mango orange, leaf green' },
      { item: 'Safety eyes', quantity: '2 x 8 mm' },
      { item: 'Polyester fibrefill' },
    ],
    pattern: {
      abbreviations: abbr('MR', 'sc', 'inc', 'dec', 'st'),
      sections: [
        { title: 'Head', rows: sphere(36, 6) },
        { title: 'Mango', rows: sphere(18, 3) },
      ],
      notes: 'Ears, arms and assembly notes are in the next update.',
    },
    shop: { price: 899, deliveryDays: 10 },
    share: false,
  },
  {
    slug: 'lotus-keychain',
    title: 'Lotus Keychain',
    category: 'accessories',
    difficulty: 'easy',
    art: { bg: '#F7E6F0', fg: '#D45D97', accent: '#7CB518', shape: 'lotus' },
    description:
      'A small layered lotus on a key ring. Shared by Meera with the Loopbook library, so any crocheter can offer it.',
    tags: ['keychain', 'lotus', 'flower', 'small gift'],
    yarnWeight: 'Sport (2)',
    hookSize: '2.0 mm',
    estimatedHours: 1.5,
    finishedSize: '5 cm across',
    materials: [
      { item: 'Cotton sport yarn: pink and green', quantity: '5 g each' },
      { item: 'Key ring with jump ring' },
    ],
    pattern: {
      abbreviations: abbr('MR', 'ch', 'sl st', 'sc', 'hdc', 'dc', 'BLO', 'st'),
      sections: [
        {
          title: 'Lotus',
          rows: [
            r('Rnd 1', 'Green: 8 sc in MR, sl st to join', 8),
            r(
              'Rnd 2',
              'Pink: *(hdc, dc, hdc) in BLO of next st, sl st in next st*, rep x4 (4 inner petals)',
            ),
            r(
              'Rnd 3',
              'Working into the front loops of Rnd 1: *(dc, 2 dc, dc) in next st, sl st in next st*, rep x4 (4 outer petals)',
            ),
            r(
              'Finish',
              'Ch 12 from the back for the loop, sl st to the base, attach the jump ring',
            ),
          ],
        },
      ],
    },
    shop: { price: 249, deliveryDays: 5 },
    share: true,
  },
];

/** Library designs the demo shop offers, with its prices (rupees) and delivery days. */
export const DEMO_OFFERINGS = [
  { slug: 'mini-amigurumi-ball', price: 199, deliveryDays: 4 },
  { slug: 'little-bee-amigurumi', price: 449, deliveryDays: 6 },
  { slug: 'everyday-market-tote', price: 899, deliveryDays: 10 },
  { slug: 'ribbed-winter-beanie', price: 699, deliveryDays: 7 },
  { slug: 'daisy-coaster', price: 149, deliveryDays: 3 },
];

export const DEMO_USERS = {
  customer: { name: 'Asha (demo)', email: 'demo.customer@example.com', role: 'customer' },
  crocheter: { name: 'Meera (demo)', email: 'demo.crocheter@example.com', role: 'crocheter' },
};

export const DEMO_SHOP = {
  handle: 'meera-loops',
  displayName: "Meera's Loops",
  bio: 'Small-batch amigurumi and cotton accessories, made to order in a sunny corner of Pune. (Demo shop)',
  city: 'Pune',
  paymentNote: 'Demo shop: no real payments. In a real shop, UPI details go here.',
  custom: {
    accepting: true,
    startingPrice: 499,
    note: 'Send a photo of what you have in mind. Small toys take about two weeks.',
  },
};
