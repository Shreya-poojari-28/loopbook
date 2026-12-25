/** Made-up API answers shared by the tests. Copy before changing: `{ ...BEE, title: 'x' }`. */

export const BEE = {
  id: 'd1',
  slug: 'little-bee',
  title: 'Little Bee',
  cover: null,
  category: { id: 'c1', name: 'Amigurumi', slug: 'amigurumi' },
  difficulty: 'easy',
  estimatedHours: 3,
  tags: [],
  original: null,
  publishedAt: '2026-01-01T00:00:00.000Z',
};

export const BEE_PAGE = {
  ...BEE,
  description: 'A small bee with striped wings.',
  images: [],
  materials: [],
  status: 'published',
  kit: {},
};

export const TOTE = {
  ...BEE,
  id: 'd2',
  slug: 'sunny-tote',
  title: 'Sunny Tote',
  category: { id: 'c2', name: 'Bags', slug: 'bags' },
};

export const CATEGORIES = [
  { id: 'c1', name: 'Amigurumi', slug: 'amigurumi', order: 1 },
  { id: 'c2', name: 'Bags', slug: 'bags', order: 2 },
];

export const SHOP = {
  handle: 'meera-loops',
  displayName: 'Meera’s Loops',
  bio: 'Small-batch amigurumi from Pune.',
  city: 'Pune',
  instagram: null,
  hasWhatsapp: true,
  custom: { accepting: true, startingPrice: 499, note: null },
  designs: [{ ...BEE, price: 449, deliveryDays: 6 }],
};

export const KIT = {
  ...BEE,
  terminology: 'US',
  materials: [{ item: 'Yellow DK yarn', quantity: '10 g' }],
  video: null,
  pattern: {
    abbreviations: [],
    sections: [
      {
        title: 'Body',
        rows: [
          { label: 'R1', text: '6 sc in magic ring', stitchCount: 6 },
          { label: 'R2', text: 'inc x6', stitchCount: 12 },
        ],
      },
    ],
    notes: '',
  },
};

export const USERS = {
  customer: { id: 'u1', name: 'Ananya', role: 'customer', favourites: [] },
  crocheter: { id: 'u2', name: 'Meera', role: 'crocheter', favourites: [] },
  admin: { id: 'a1', name: 'Shreya', role: 'admin' },
};

/** A page of a list, the way the API sends it. */
export const listOf = (items, extra) => ({
  data: items,
  meta: { page: 1, limit: 12, total: items.length, pages: 1, ...extra },
});

/** An API error. */
export const failure = (status, code, message) => ({ status, data: { code, message } });
