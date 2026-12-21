import mongoose from 'mongoose';

import { CrocheterProfile, HANDLE_PATTERN } from '../models/CrocheterProfile.js';
import { Design } from '../models/Design.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

import { GALLERY_FILTER, toCard } from './gallery.service.js';

const handleTaken = () =>
  ApiError.conflict('That handle is taken', { handle: 'is already taken, please pick another' });

/**
 * The crocheter's own view: everything, including private contact and payment details,
 * with each offering's design card and whether it currently shows in the shop.
 */
async function toOwnShop(profile) {
  const json = profile.toJSON();
  delete json.user;
  // Cleared fields come back as null so a settings form can show them empty.
  for (const key of ['bio', 'city', 'whatsapp', 'instagram', 'paymentNote']) json[key] ??= null;
  json.custom = { startingPrice: null, note: null, ...json.custom };
  json.offerings = await describeOfferings(profile.user, profile.offerings);
  return { ...json, shopPath: `/c/${profile.handle}` };
}

/** GET /shops/me. null until the crocheter has set up their shop. */
export async function getMyShop(user) {
  const profile = await CrocheterProfile.findOne({ user: user._id });
  return profile ? toOwnShop(profile) : null;
}

/**
 * PATCH /shops/me. The first save creates the shop and must include a handle;
 * the shop name defaults to the account name. null clears optional fields.
 */
export async function updateMyShop(user, body) {
  let profile = await CrocheterProfile.findOne({ user: user._id });
  if (!profile) {
    if (!body.handle) {
      throw ApiError.validation({ handle: 'Pick a handle for your shop link' });
    }
    profile = new CrocheterProfile({ user: user._id, displayName: user.name });
  }

  const { custom, ...rest } = body;
  for (const [key, value] of Object.entries(rest)) {
    if (value !== undefined) profile.set(key, value === null ? undefined : value);
  }
  for (const [key, value] of Object.entries(custom ?? {})) {
    if (value !== undefined) profile.set(`custom.${key}`, value === null ? undefined : value);
  }

  try {
    await profile.save();
  } catch (err) {
    if (err?.code === 11000 && err.keyPattern?.handle) throw handleTaken();
    throw err;
  }
  return toOwnShop(profile);
}

/**
 * GET /shops/:handle. The public shop: profile, Instagram, custom-order card and the
 * designs on offer with this crocheter's price and delivery time. WhatsApp and the
 * payment note stay private until a request is sent.
 * A design shows only while the offering is active and the design is published and either
 * in the library or this crocheter's own original.
 */
export async function getShop(rawHandle) {
  const handle = String(rawHandle).trim().toLowerCase();
  // Any malformed handle is just a shop that doesn't exist.
  const profile = HANDLE_PATTERN.test(handle)
    ? await CrocheterProfile.findOne({ handle }).lean()
    : null;
  // A shop closes (but is kept) if an admin turns its owner back into a customer.
  if (!profile || !(await User.exists({ _id: profile.user, role: 'crocheter' }))) {
    throw ApiError.notFound('Shop not found');
  }

  const active = profile.offerings.filter((o) => o.active);
  const designs = active.length
    ? await Design.find({
        _id: { $in: active.map((o) => o.design) },
        status: 'published',
        $or: [
          { visibility: GALLERY_FILTER.visibility, review: GALLERY_FILTER.review },
          { owner: profile.user },
        ],
      })
        .select('title slug images category difficulty estimatedHours tags owner publishedAt')
        .slice('images', 1)
        .populate('category', 'name slug')
        .populate('owner', 'name')
        .lean()
    : [];
  const byId = new Map(designs.map((d) => [String(d._id), d]));

  return {
    handle: profile.handle,
    displayName: profile.displayName,
    bio: profile.bio ?? null,
    city: profile.city ?? null,
    instagram: profile.instagram ?? null,
    hasWhatsapp: Boolean(profile.whatsapp),
    custom: profile.custom?.accepting
      ? {
          accepting: true,
          startingPrice: profile.custom.startingPrice ?? null,
          note: profile.custom.note ?? null,
        }
      : { accepting: false },
    // In the order the crocheter arranged them.
    designs: active
      .filter((o) => byId.has(String(o.design)))
      .map((o) => ({
        ...toCard(byId.get(String(o.design))),
        price: o.price,
        deliveryDays: o.deliveryDays,
      })),
  };
}

// ---------- offerings ----------

const isOwn = (design, userId) =>
  design.owner && String(design.owner._id ?? design.owner) === String(userId);
const inLibrary = (design) =>
  design.visibility === GALLERY_FILTER.visibility &&
  GALLERY_FILTER.review.$in.includes(design.review);

/** Shown in the public shop right now. */
export const isShown = (design, userId) =>
  design.status === 'published' && (inLibrary(design) || isOwn(design, userId));

/** May be newly added: library designs, or own originals that aren't hidden (a draft can be priced early). */
const canAdd = (design, userId) =>
  isOwn(design, userId) ? design.status !== 'hidden' : isShown(design, userId);

const OFFER_FIELDS =
  'title slug images category difficulty estimatedHours tags owner publishedAt status visibility review';

async function loadDesigns(ids) {
  const designs = await Design.find({ _id: { $in: ids } })
    .select(OFFER_FIELDS)
    .slice('images', 1)
    .populate('category', 'name slug')
    .populate('owner', 'name')
    .lean();
  return new Map(designs.map((d) => [String(d._id), d]));
}

/** Offerings with their design card; available = shows in the public shop now. */
async function describeOfferings(userId, offerings) {
  const designs = await loadDesigns(offerings.map((o) => o.design));
  return offerings.map((o) => {
    const design = designs.get(String(o.design));
    return {
      design: design ? toCard(design) : { id: String(o.design), title: null },
      price: o.price,
      deliveryDays: o.deliveryDays,
      active: o.active,
      available: Boolean(design && isShown(design, userId)),
      ...(design && design.status !== 'published' ? { designStatus: design.status } : {}),
    };
  });
}

/**
 * PUT /shops/me/offerings. Replaces the whole list; its order is the shop's order.
 * New designs must be offerable (library designs or own originals). Designs already in
 * the list that have since become unavailable may stay, so they never block a save;
 * they simply don't show in the shop.
 */
export async function setMyOfferings(user, offerings) {
  const profile = await CrocheterProfile.findOne({ user: user._id });
  if (!profile) throw ApiError.validation({ handle: 'Set up your shop first' });

  const fields = {};
  const seen = new Map();
  offerings.forEach((o, i) => {
    if (seen.has(o.design))
      fields[`offerings.${i}.design`] = `Already in your list (item ${seen.get(o.design) + 1})`;
    else seen.set(o.design, i);
  });

  const existing = new Set(profile.offerings.map((o) => String(o.design)));
  const designs = await loadDesigns(offerings.map((o) => new mongoose.Types.ObjectId(o.design)));
  offerings.forEach((o, i) => {
    const key = `offerings.${i}.design`;
    if (fields[key]) return;
    const design = designs.get(o.design);
    if (existing.has(o.design)) return;
    if (!design) fields[key] = 'Design not found';
    else if (!canAdd(design, user._id)) fields[key] = "You can't offer this design";
  });
  if (Object.keys(fields).length) throw ApiError.validation(fields);

  profile.offerings = offerings;
  await profile.save();
  return describeOfferings(user._id, profile.offerings);
}
