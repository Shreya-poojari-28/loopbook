/** Finding a crocheter without a shop link: the list of shops, and who offers a design. */
import { CrocheterProfile } from '../models/CrocheterProfile.js';
import { Design } from '../models/Design.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

import { GALLERY_FILTER } from './gallery.service.js';

const COVERS = 3;
/** More than anyone would compare on a design page; the cheapest come first. */
const MAX_MAKERS = 50;

/** Shops that want to be found and that a customer can reach. */
const FINDABLE = Object.freeze({
  listed: { $ne: false }, // shops from before this setting have no value: listed
  $or: [{ whatsapp: { $type: 'string' } }, { instagram: { $type: 'string' } }],
});

/** Drops shops that closed because an admin turned their owner back into a customer. */
const OWNER_IS_CROCHETER = [
  {
    $lookup: {
      from: User.collection.name,
      localField: 'user',
      foreignField: '_id',
      pipeline: [{ $match: { role: 'crocheter' } }, { $project: { _id: 1 } }],
      as: 'account',
    },
  },
  { $match: { 'account.0': { $exists: true } } },
];

/**
 * GET /shops. Shops ready for orders: at least one design showing, or custom orders open.
 * The same designs count as on the shop's own page (see getShop). Biggest shops first.
 * startingPrice is the lowest price in the shop, or null when it has none.
 */
export async function listShops({ page, limit }) {
  const [result] = await CrocheterProfile.aggregate([
    {
      $match: {
        ...FINDABLE,
        $and: [{ $or: [{ 'custom.accepting': true }, { 'offerings.active': true }] }],
      },
    },
    ...OWNER_IS_CROCHETER,
    {
      $lookup: {
        from: Design.collection.name,
        localField: 'offerings.design',
        foreignField: '_id',
        let: { owner: '$user' },
        pipeline: [
          {
            $match: {
              status: 'published',
              $or: [
                { visibility: GALLERY_FILTER.visibility, review: GALLERY_FILTER.review },
                { $expr: { $eq: ['$owner', '$$owner'] } },
              ],
            },
          },
          { $project: { cover: { $first: '$images' } } },
        ],
        as: 'designs',
      },
    },
    {
      $set: {
        shown: {
          $filter: {
            input: '$offerings',
            as: 'o',
            cond: { $and: ['$$o.active', { $in: ['$$o.design', '$designs._id'] }] },
          },
        },
      },
    },
    { $match: { $or: [{ 'custom.accepting': true }, { 'shown.0': { $exists: true } }] } },
    { $set: { designCount: { $size: '$shown' }, lowest: { $min: '$shown.price' } } },
    { $sort: { designCount: -1, displayName: 1, _id: 1 } },
    {
      $facet: {
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        count: [{ $count: 'n' }],
      },
    },
  ]);

  const total = result.count[0]?.n ?? 0;
  return {
    items: result.items.map(toShopCard),
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

function toShopCard(profile) {
  const covers = new Map(profile.designs.map((d) => [String(d._id), d.cover]));
  const custom = Boolean(profile.custom?.accepting);
  const prices = [profile.lowest, custom ? profile.custom.startingPrice : null].filter(
    Number.isFinite,
  );
  return {
    handle: profile.handle,
    displayName: profile.displayName,
    city: profile.city ?? null,
    bio: profile.bio ?? null,
    designCount: profile.designCount,
    startingPrice: prices.length ? Math.min(...prices) : null,
    acceptsCustom: custom,
    // The first designs in the crocheter's own order.
    covers: profile.shown
      .map((o) => covers.get(String(o.design)))
      .filter(Boolean)
      .slice(0, COVERS)
      .map(({ url, alt }) => ({ url, alt })),
  };
}

/**
 * GET /designs/:slug/shops. Who can make a library design, cheapest first. An original that
 * isn't in the library is only sold in its maker's shop, so its list is empty.
 */
export async function listDesignShops(slug) {
  const design = await Design.findOne({ slug, status: 'published' })
    .select('visibility review')
    .lean();
  if (!design) throw ApiError.notFound('Design not found');
  const inLibrary =
    design.visibility === GALLERY_FILTER.visibility &&
    GALLERY_FILTER.review.$in.includes(design.review);
  if (!inLibrary) return [];

  return CrocheterProfile.aggregate([
    {
      $match: { ...FINDABLE, offerings: { $elemMatch: { design: design._id, active: true } } },
    },
    ...OWNER_IS_CROCHETER,
    { $unwind: '$offerings' },
    { $match: { 'offerings.design': design._id, 'offerings.active': true } },
    { $sort: { 'offerings.price': 1, 'offerings.deliveryDays': 1, displayName: 1, _id: 1 } },
    { $limit: MAX_MAKERS },
    {
      $project: {
        _id: 0,
        handle: 1,
        displayName: 1,
        city: { $ifNull: ['$city', null] },
        price: '$offerings.price',
        deliveryDays: '$offerings.deliveryDays',
      },
    },
  ]);
}
