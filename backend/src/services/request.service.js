import { getEnv } from '../config/env.js';
import { nextNumber } from '../models/Counter.js';
import { CrocheterProfile, HANDLE_PATTERN } from '../models/CrocheterProfile.js';
import { Design } from '../models/Design.js';
import { Request } from '../models/Request.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { TRACKING_PATTERN, displayCode, makeTrackingCode } from '../utils/trackingCode.js';

import { deleteRefs, uploadRefs } from './refs.service.js';
import { isShown } from './shop.service.js';

const FIRST_REQUEST_NUMBER = 1001;
// A second identical send this soon is a double-click, not a new order.
const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

async function findShop(rawHandle) {
  const handle = String(rawHandle).trim().toLowerCase();
  const profile = HANDLE_PATTERN.test(handle)
    ? await CrocheterProfile.findOne({ handle }).lean()
    : null;
  // A shop closes (but is kept) if an admin turns its owner back into a customer.
  if (!profile || !(await User.exists({ _id: profile.user, role: 'crocheter' }))) {
    throw ApiError.notFound('Shop not found');
  }
  return profile;
}

/** "Hi Priya! I just requested *Honey Bear* (pink, standard). Request RQ-1042: <link>" */
function whatsappMessage({ shopName, title, options, number, trackingUrl, references = [] }) {
  const picked = [options?.colour, options?.size].filter(Boolean).join(', ');
  const refs = references.length
    ? `\nReference photos: ${references.map((r) => r.url).join(' ')}`
    : '';
  return `Hi ${shopName}! I just requested *${title}*${picked ? ` (${picked})` : ''}. Request RQ-${number}: ${trackingUrl}${refs}`;
}

/** The normal path; declined / cancelled end it early. */
export const STATUS_STEPS = Object.freeze([
  'sent',
  'accepted',
  'paid',
  'in_progress',
  'shipped',
  'finished',
]);
const CLOSED = new Set(['declined', 'cancelled']);
// The payment note is shown once the maker has accepted, so nobody pays before that.
const PAYMENT_VISIBLE = new Set(['accepted', 'paid', 'in_progress', 'shipped', 'finished']);

/** Agreed date for custom orders; otherwise accepted date + delivery days. null before accept. */
export function expectedByOf(request) {
  if (request.custom?.agreedDate) return request.custom.agreedDate;
  const acceptedAt = request.timeline?.find((t) => t.status === 'accepted')?.at;
  return acceptedAt && request.deliveryDays
    ? new Date(new Date(acceptedAt).getTime() + request.deliveryDays * 86_400_000)
    : null;
}

/** Each step with when it happened, for the status timeline UI. */
function describeSteps(request) {
  const reachedAt = new Map();
  for (const entry of request.timeline ?? []) reachedAt.set(entry.status, entry.at);
  const current = STATUS_STEPS.indexOf(request.status);
  return STATUS_STEPS.map((status, i) => ({
    status,
    done: current >= i || reachedAt.has(status),
    current: request.status === status,
    at: reachedAt.get(status) ?? null,
  }));
}

const toDesignSummary = (design) =>
  design
    ? {
        id: String(design._id),
        title: design.title,
        slug: design.slug,
        cover: design.images?.[0] ?? null,
      }
    : null;

const toShopSummary = (profile) =>
  profile ? { handle: profile.handle, displayName: profile.displayName } : null;

/**
 * What the customer sees, both right after sending and on /track/:code.
 * The shop's WhatsApp and Instagram are included (the request exists, so they may talk);
 * the payment note only from "accepted" on.
 */
function toCustomerView(request, profile, design) {
  const code = displayCode(request.trackingCode);
  const trackingUrl = `${getEnv().CLIENT_URL[0]}/track/${code}`;
  const title = design?.title ?? 'a custom piece';
  const message = profile
    ? whatsappMessage({
        shopName: profile.displayName,
        title,
        options: request.custom
          ? { colour: request.custom.colours, size: request.custom.size }
          : request.options,
        number: request.number,
        trackingUrl,
        references: request.custom?.references ?? [],
      })
    : null;
  const expectedBy = expectedByOf(request);
  const closing = CLOSED.has(request.status)
    ? [...(request.timeline ?? [])].reverse().find((t) => t.status === request.status)
    : null;

  return {
    number: request.number,
    trackingCode: code,
    trackingPath: `/track/${code}`,
    trackingUrl,
    type: request.type,
    status: request.status,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
    customerName: request.customer?.name ?? null,
    design: toDesignSummary(design),
    custom: request.custom ?? null,
    options: request.options ?? {},
    price: request.price ?? null,
    deliveryDays: request.deliveryDays ?? null,
    expectedBy,
    steps: describeSteps(request),
    closed: closing ? { status: closing.status, at: closing.at, note: closing.note ?? null } : null,
    timeline: (request.timeline ?? []).map(({ status, at, by, note }) => ({
      status,
      at,
      by,
      note: note ?? null,
    })),
    shop: toShopSummary(profile),
    contact: profile
      ? {
          whatsapp: profile.whatsapp ?? null,
          whatsappUrl: profile.whatsapp
            ? `https://wa.me/${profile.whatsapp}?text=${encodeURIComponent(message)}`
            : null,
          instagram: profile.instagram ?? null,
          instagramUrl: profile.instagram ? `https://instagram.com/${profile.instagram}` : null,
          message, // for copying into Instagram DMs
        }
      : null,
    paymentNote: PAYMENT_VISIBLE.has(request.status) ? (profile?.paymentNote ?? null) : null,
  };
}

/**
 * The account a request belongs to: only signed-in customers. A crocheter or admin filling in
 * the form (say, for someone who ordered by phone) sends it like a guest.
 */
const senderOf = (user) => (user?.role === 'customer' ? user._id : null);

/**
 * POST /shops/:handle/requests. No login needed; a signed-in customer (`user`) also gets it
 * in their own list. The design must be an active offering that currently shows in this
 * shop; its price and delivery days are copied onto the request.
 * @returns {{ confirmation: object, duplicate: boolean }}
 */
export async function createDesignRequest(handle, { design: designId, customer, options }, user) {
  const profile = await findShop(handle);

  const offering = profile.offerings.find((o) => o.active && String(o.design) === designId);
  const design = offering
    ? await Design.findById(designId)
        .select('title slug images status visibility review owner')
        .slice('images', 1)
        .lean()
    : null;
  if (!design || !isShown(design, profile.user)) {
    throw ApiError.validation({ design: "This shop doesn't offer this design right now" });
  }

  const contact = customer.whatsapp
    ? { 'customer.whatsapp': customer.whatsapp }
    : { 'customer.instagram': customer.instagram };
  const customerUser = senderOf(user);
  const recent = await Request.findOne({
    crocheter: profile.user,
    customerUser, // someone else's request is never a double-click
    design: design._id,
    status: 'sent',
    createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
    ...contact,
  }).lean();
  if (recent) return { confirmation: toCustomerView(recent, profile, design), duplicate: true };

  const number = await nextNumber('request', FIRST_REQUEST_NUMBER);
  const request = await Request.create({
    number,
    trackingCode: makeTrackingCode(number),
    type: 'design',
    crocheter: profile.user,
    design: design._id,
    customerUser,
    customer,
    price: offering.price,
    deliveryDays: offering.deliveryDays,
    options,
    status: 'sent',
    timeline: [{ status: 'sent', by: 'customer' }],
  });

  Design.updateOne({ _id: design._id }, { $inc: { 'stats.requests': 1 } }).catch((err) =>
    console.error(`[requests] request count failed: ${err.message}`),
  );
  return { confirmation: toCustomerView(request, profile, design), duplicate: false };
}

/**
 * GET /track/:code. The customer's status page: no login, the unguessable code is the key.
 * Codes are matched case-insensitively; a malformed code is just not found.
 */
export async function getTracking(rawCode) {
  const code = String(rawCode).trim().toLowerCase();
  const request = TRACKING_PATTERN.test(code)
    ? await Request.findOne({ trackingCode: code }).lean()
    : null;
  if (!request) throw ApiError.notFound('No request with this tracking code');

  const [profile, design] = await Promise.all([
    CrocheterProfile.findOne({ user: request.crocheter })
      .select('handle displayName whatsapp instagram paymentNote')
      .lean(),
    request.design
      ? Design.findById(request.design).select('title slug images').slice('images', 1).lean()
      : null,
  ]);
  return toCustomerView(request, profile, design);
}

/**
 * GET /requests/mine. The signed-in person's own requests, newest first. Short cards for a
 * list; the tracking page (`trackingPath`) has the timeline, contact links and payment note.
 */
export async function listMine(user, { page, limit }) {
  const filter = { customerUser: user._id };
  const [docs, total] = await Promise.all([
    Request.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({ path: 'design', select: { title: 1, slug: 1, images: { $slice: 1 } } })
      .lean(),
    Request.countDocuments(filter),
  ]);
  const profiles = await CrocheterProfile.find({ user: { $in: docs.map((d) => d.crocheter) } })
    .select('user handle displayName')
    .lean();
  const shops = new Map(profiles.map((p) => [String(p.user), p]));

  const items = docs.map((request) => {
    const code = displayCode(request.trackingCode);
    return {
      id: String(request._id),
      number: request.number,
      trackingCode: code,
      trackingPath: `/track/${code}`,
      type: request.type,
      status: request.status,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
      design: toDesignSummary(request.design),
      // What they asked for, as custom requests have no design title.
      description: request.custom?.description ?? null,
      price: request.price ?? null,
      expectedBy: expectedByOf(request),
      shop: toShopSummary(shops.get(String(request.crocheter))),
    };
  });
  return { items, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}

/**
 * POST /shops/:handle/custom-requests. No login needed (see createDesignRequest).
 * The shop must be accepting custom orders.
 * Everything is checked before any photo is uploaded; photos go to loopbook/refs/ and are
 * removed again if the request can't be saved. The price is agreed later, on accept.
 * @param {Express.Multer.File[]} files already checked to be jpg / png / webp
 */
export async function createCustomRequest(handle, body, files, user) {
  const profile = await findShop(handle);
  if (!profile.custom?.accepting) {
    throw new ApiError(409, 'CUSTOM_CLOSED', "This maker isn't taking custom orders right now");
  }

  const { name, whatsapp, instagram, ...custom } = body;
  const customer = { name, ...(whatsapp ? { whatsapp } : {}), ...(instagram ? { instagram } : {}) };
  const contact = whatsapp
    ? { 'customer.whatsapp': whatsapp }
    : { 'customer.instagram': instagram };
  const customerUser = senderOf(user);
  const recent = await Request.findOne({
    crocheter: profile.user,
    customerUser,
    type: 'custom',
    status: 'sent',
    'custom.description': custom.description,
    createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
    ...contact,
  }).lean();
  if (recent) return { confirmation: toCustomerView(recent, profile, null), duplicate: true };

  const references = files.length ? await uploadRefs(files) : [];
  try {
    const number = await nextNumber('request', FIRST_REQUEST_NUMBER);
    const request = await Request.create({
      number,
      trackingCode: makeTrackingCode(number),
      type: 'custom',
      crocheter: profile.user,
      design: null,
      customerUser,
      customer,
      custom: { ...custom, references },
      status: 'sent',
      timeline: [{ status: 'sent', by: 'customer' }],
    });
    return { confirmation: toCustomerView(request, profile, null), duplicate: false };
  } catch (err) {
    await deleteRefs(references.map((r) => r.publicId));
    throw err;
  }
}
