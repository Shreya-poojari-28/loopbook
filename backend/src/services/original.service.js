import { CrocheterProfile, MAX_OFFERINGS } from '../models/CrocheterProfile.js';
import { Design } from '../models/Design.js';
import { Request } from '../models/Request.js';
import { ApiError } from '../utils/ApiError.js';
import { createOriginalSchema } from '../validators/design.validators.js';

import { applyDesignUpdate, buildDesign, removeDesign } from './design.service.js';
import { toCard } from './gallery.service.js';

/** Price and delivery live on the crocheter's shop offering, not on the design. */
const SHOP_FIELDS = ['price', 'deliveryDays'];

async function requireShop(user) {
  const profile = await CrocheterProfile.findOne({ user: user._id });
  if (!profile) throw ApiError.validation({ shop: 'Set up your shop first' });
  return profile;
}

/** Own designs only; anyone else's looks missing. */
async function findMine(user, id) {
  const design = await Design.findOne({ _id: id, owner: user._id });
  if (!design) throw ApiError.notFound('Design not found');
  return design;
}

/**
 * Adds or changes the owner's own offering with one atomic update, so two requests at once
 * (double click, two tabs) can't overwrite each other. Returns the shop's offerings after.
 */
async function upsertOwnOffering(user, designId, values) {
  const set = Object.fromEntries(Object.entries(values).map(([k, v]) => [`offerings.$.${k}`, v]));
  const changed = await CrocheterProfile.findOneAndUpdate(
    { user: user._id, 'offerings.design': designId },
    { $set: set },
    { returnDocument: 'after', projection: { offerings: 1 } },
  ).lean();
  if (changed) return changed;

  const missing = SHOP_FIELDS.filter((k) => values[k] === undefined);
  if (missing.length) {
    throw ApiError.validation(
      Object.fromEntries(missing.map((k) => [k, 'Needed to add this design back to your shop'])),
    );
  }
  const added = await CrocheterProfile.findOneAndUpdate(
    {
      user: user._id,
      'offerings.design': { $ne: designId },
      [`offerings.${MAX_OFFERINGS - 1}`]: { $exists: false },
    },
    {
      $push: {
        offerings: { $each: [{ design: designId, ...values, active: true }], $position: 0 },
      },
    },
    { returnDocument: 'after', projection: { offerings: 1 } },
  ).lean();
  if (added) return added;
  if (await CrocheterProfile.exists({ user: user._id, 'offerings.design': designId })) {
    return upsertOwnOffering(user, designId, values); // added at the same moment by another request
  }
  throw ApiError.validation({ offerings: `Your shop can list at most ${MAX_OFFERINGS} designs` });
}

function withOffering(design, profile) {
  const offering = profile?.offerings.find((o) => String(o.design) === String(design._id));
  return {
    price: offering?.price ?? null,
    deliveryDays: offering?.deliveryDays ?? null,
    inShop: Boolean(offering?.active),
  };
}

/** The editor's view: every field, plus price / delivery and review state. */
function toOwnDesign(design, profile) {
  const json = design.toJSON();
  delete json.createdBy;
  delete json.owner;
  json.hidden = design.hidden ? { reason: design.hidden.reason, at: design.hidden.at } : null;
  return { ...json, ...withOffering(design, profile) };
}

/** GET /designs/mine: list for "My designs", newest change first. */
export async function listMine(user) {
  const [designs, profile] = await Promise.all([
    Design.find({ owner: user._id })
      .select(
        'title slug images category difficulty estimatedHours tags owner publishedAt status visibility review reviewReason patternPrivate hidden.reason hidden.at updatedAt',
      )
      .slice('images', 1)
      .sort({ updatedAt: -1 })
      .limit(200)
      .populate('category', 'name slug')
      .populate('owner', 'name')
      .lean(),
    CrocheterProfile.findOne({ user: user._id }).select('offerings').lean(),
  ]);
  return designs.map((d) => ({
    ...toCard(d),
    status: d.status,
    visibility: d.visibility,
    review: d.review,
    reviewReason: d.reviewReason ?? null,
    patternPrivate: Boolean(d.patternPrivate),
    hidden: d.hidden ? { reason: d.hidden.reason, at: d.hidden.at } : null,
    updatedAt: d.updatedAt,
    ...withOffering(d, profile),
  }));
}

/** GET /designs/mine/:id: everything the editor needs. */
export async function getMine(user, id) {
  const [design, profile] = await Promise.all([
    findMine(user, id),
    CrocheterProfile.findOne({ user: user._id }).select('offerings').lean(),
  ]);
  return toOwnDesign(design, profile);
}

/**
 * POST /designs/mine. A new original, shop-only, live at once (unless saved as a draft),
 * and added to the crocheter's shop with its price and delivery days. The pattern stays
 * private to the owner.
 */
export async function createMine(user, body) {
  await requireShop(user);
  const { price, deliveryDays, patternPrivate = true, ...fields } = body;

  const design = await buildDesign(fields, {
    createdBy: user._id,
    owner: user._id,
    visibility: 'shop',
    review: 'none',
    patternPrivate,
  });
  let profile;
  try {
    profile = await upsertOwnOffering(user, design._id, { price, deliveryDays });
  } catch (err) {
    await removeDesign(design, { ownShopUser: user._id });
    throw err;
  }
  return toOwnDesign(design, profile);
}

/**
 * PATCH /designs/mine/:id. Price / delivery update the shop offering.
 * A design an admin has hidden can't be edited. Changing a design that is shared with the
 * library (pending or approved) sends it back for review, so nothing unchecked reaches it.
 */
export async function updateMine(user, id, body) {
  const design = await findMine(user, id);
  if (design.status === 'hidden') {
    throw new ApiError(
      409,
      'DESIGN_HIDDEN',
      'An admin has hidden this design, so it can no longer be edited',
    );
  }

  const shop = Object.fromEntries(
    SHOP_FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]),
  );
  const fields = Object.fromEntries(Object.entries(body).filter(([k]) => !SHOP_FIELDS.includes(k)));

  if (fields.patternPrivate === true && design.visibility === 'library') {
    throw ApiError.validation({
      patternPrivate:
        'Designs shared with the library show their video and pattern to the crocheters who make them',
    });
  }

  let profile = await requireShop(user);
  if (Object.keys(fields).length) {
    const contentChanged = Object.keys(fields).some(
      (k) => !['status', 'patternPrivate'].includes(k),
    );
    if (contentChanged && design.visibility === 'library' && design.review !== 'none') {
      design.set({
        review: 'pending',
        reviewedBy: undefined,
        reviewedAt: undefined,
        reviewReason: undefined,
      });
    }
    await applyDesignUpdate(design, fields);
  }

  if (Object.keys(shop).length) profile = await upsertOwnOffering(user, design._id, shop);
  return toOwnDesign(design, profile);
}

/**
 * DELETE /designs/mine/:id. Refused once there are orders for it, or other shops offer it
 * (after it was shared with the library); otherwise removes it from the shop, deletes its
 * images and takes it out of favourites.
 */
export async function deleteMine(user, id) {
  const design = await findMine(user, id);
  return removeDesign(design, {
    ownShopUser: user._id,
    inUseHint: 'Save it as a draft instead to take it out of your shop.',
  });
}

/**
 * POST /designs/mine/:id/share. Sends a published original to the admin review queue.
 * Until it's approved it stays in the owner's shop only and its pattern stays private.
 * A rejected design can be shared again (usually after changes).
 */
export async function shareMine(user, id) {
  const design = await findMine(user, id);
  if (design.status === 'hidden') {
    throw new ApiError(
      409,
      'DESIGN_HIDDEN',
      'An admin has hidden this design, so it cannot be shared',
    );
  }
  if (design.review === 'pending') {
    throw new ApiError(409, 'ALREADY_IN_REVIEW', 'This design is already waiting for review');
  }
  if (design.review === 'approved') {
    throw new ApiError(409, 'ALREADY_SHARED', 'This design is already in the library');
  }
  if (design.status !== 'published' || design.images.length === 0) {
    throw ApiError.validation({
      status: 'Publish the design with at least one photo before sharing it',
    });
  }

  design.set({
    visibility: 'library',
    review: 'pending',
    reviewReason: undefined,
    reviewedBy: undefined,
    reviewedAt: undefined,
  });
  await design.save();
  const profile = await CrocheterProfile.findOne({ user: user._id }).select('offerings').lean();
  return toOwnDesign(design, profile);
}

const DAY_MS = 86_400_000;

/**
 * POST /requests/:id/to-design. "Turn into a design": a draft original made from one of the
 * crocheter's finished custom orders. Copies the agreed price and the delivery time it took;
 * not the customer's reference photos or words (they belong to the customer). One design
 * per order. The crocheter adds photos of the finished piece, the pattern, and publishes.
 */
export async function designFromRequest(user, requestId, body) {
  const request = await Request.findOne({ _id: requestId, crocheter: user._id }).lean();
  if (!request) throw ApiError.notFound('Request not found');
  if (request.type !== 'custom') {
    throw new ApiError(409, 'NOT_CUSTOM', 'Only custom orders can be turned into a design');
  }
  if (request.status !== 'finished') {
    throw new ApiError(409, 'NOT_FINISHED', 'Finish (deliver) the order first');
  }
  const existing = await Design.findOne({ fromRequest: request._id }).select('_id').lean();
  if (existing) {
    throw new ApiError(409, 'ALREADY_A_DESIGN', 'This order is already a design', {
      design: String(existing._id),
    });
  }

  const acceptedAt = request.timeline?.find((t) => t.status === 'accepted')?.at;
  const agreed = request.custom?.agreedDate;
  const tookDays =
    acceptedAt && agreed
      ? Math.min(365, Math.max(1, Math.ceil((new Date(agreed) - new Date(acceptedAt)) / DAY_MS)))
      : undefined;

  const parsed = createOriginalSchema.safeParse({
    ...body,
    price: body.price ?? request.price,
    deliveryDays: body.deliveryDays ?? tookDays,
    status: 'draft',
  });
  if (!parsed.success) throw parsed.error;

  const created = await createMine(user, parsed.data);
  try {
    await Design.updateOne({ _id: created.id }, { fromRequest: request._id });
  } catch (err) {
    // Two clicks at once: keep the first design, undo this one.
    await removeDesign(await Design.findById(created.id), { ownShopUser: user._id });
    if (err?.code === 11000) {
      throw new ApiError(409, 'ALREADY_A_DESIGN', 'This order is already a design');
    }
    throw err;
  }
  return { ...created, fromRequest: String(request._id) };
}
