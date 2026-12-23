import mongoose from 'mongoose';

import { CrocheterProfile } from '../models/CrocheterProfile.js';
import { Design } from '../models/Design.js';
import { REQUEST_STATUSES, Request } from '../models/Request.js';
import { ApiError } from '../utils/ApiError.js';
import { displayCode } from '../utils/trackingCode.js';

import { expectedByOf } from './request.service.js';

/** Where each status may go next. Everything else is refused. */
export const TRANSITIONS = Object.freeze({
  sent: ['accepted', 'declined'],
  accepted: ['paid', 'cancelled'],
  paid: ['in_progress', 'cancelled'],
  in_progress: ['shipped', 'cancelled'],
  shipped: ['finished'],
  finished: [],
  declined: [],
  cancelled: [],
});

/** Inbox tabs. */
export const STATUS_GROUPS = Object.freeze({
  new: ['sent'],
  active: ['accepted', 'paid', 'in_progress', 'shipped'],
  done: ['finished', 'declined', 'cancelled'],
});

// Cover only: the first image.
const DESIGN_FIELDS = { title: 1, slug: 1, images: { $slice: 1 } };

/** One request as the crocheter sees it: with the customer's contact and the next allowed steps. */
function toInboxItem(request, shopName, madeDesign = null) {
  const { customer } = request;
  const design =
    request.design && typeof request.design === 'object' && request.design.title
      ? request.design
      : null;
  const what = design?.title ?? 'custom piece';
  const hello = `Hi ${customer.name}! This is ${shopName ?? 'your maker'} about your Loopbook request RQ-${request.number} (${what}).`;
  return {
    id: String(request._id),
    number: request.number,
    trackingCode: displayCode(request.trackingCode),
    type: request.type,
    status: request.status,
    allowedNext: TRANSITIONS[request.status] ?? [],
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
    customer: {
      name: customer.name,
      whatsapp: customer.whatsapp ?? null,
      whatsappUrl: customer.whatsapp
        ? `https://wa.me/${customer.whatsapp}?text=${encodeURIComponent(hello)}`
        : null,
      instagram: customer.instagram ?? null,
      instagramUrl: customer.instagram ? `https://instagram.com/${customer.instagram}` : null,
    },
    design: design
      ? {
          id: String(design._id),
          title: design.title,
          slug: design.slug,
          cover: design.images?.[0] ?? null,
        }
      : null,
    custom: request.custom ?? null,
    options: request.options ?? {},
    price: request.price ?? null,
    deliveryDays: request.deliveryDays ?? null,
    // The original made from this custom order with "Turn into a design", if any.
    madeDesign,
    expectedBy: expectedByOf(request),
    completedRows: request.progress?.completedRows ?? [],
    timeline: (request.timeline ?? []).map(({ status, at, by, note }) => ({
      status,
      at,
      by,
      note: note ?? null,
    })),
  };
}

/** Request id → { id, title, status } of the design made from it ("Turn into a design"). */
async function madeDesignsFor(requests) {
  const ids = requests.filter((r) => r.type === 'custom').map((r) => r._id);
  if (!ids.length) return new Map();
  const designs = await Design.find({ fromRequest: { $in: ids } })
    .select('title status fromRequest')
    .lean();
  return new Map(
    designs.map((d) => [
      String(d.fromRequest),
      { id: String(d._id), title: d.title, status: d.status },
    ]),
  );
}

async function shopNameOf(userId) {
  const profile = await CrocheterProfile.findOne({ user: userId }).select('displayName').lean();
  return profile?.displayName ?? null;
}

/**
 * GET /requests/inbox. The crocheter's requests, newest first.
 * `statuses` comes from ?status= (exact statuses and/or new / active / done).
 * meta.counts has a count per status and per group, for the tabs.
 */
export async function listInbox(user, { statuses, page, limit }) {
  const filter = { crocheter: user._id };
  if (statuses?.length) filter.status = { $in: statuses };

  const [docs, total, grouped, shopName] = await Promise.all([
    Request.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({ path: 'design', select: DESIGN_FIELDS })
      .lean(),
    Request.countDocuments(filter),
    Request.aggregate([
      { $match: { crocheter: new mongoose.Types.ObjectId(String(user._id)) } },
      { $group: { _id: '$status', n: { $sum: 1 } } },
    ]),
    shopNameOf(user._id),
  ]);

  const made = await madeDesignsFor(docs);
  const byStatus = Object.fromEntries(REQUEST_STATUSES.map((s) => [s, 0]));
  for (const { _id, n } of grouped) byStatus[_id] = n;
  const counts = { ...byStatus };
  for (const [group, list] of Object.entries(STATUS_GROUPS)) {
    counts[group] = list.reduce((sum, s) => sum + byStatus[s], 0);
  }
  counts.all = Object.values(byStatus).reduce((a, b) => a + b, 0);

  return {
    items: docs.map((d) => toInboxItem(d, shopName, made.get(String(d._id)))),
    meta: { page, limit, total, pages: Math.ceil(total / limit), counts },
  };
}

async function findOwn(user, id) {
  const request = await Request.findOne({ _id: id, crocheter: user._id })
    .populate({ path: 'design', select: DESIGN_FIELDS })
    .lean();
  // Someone else's request looks exactly like a missing one.
  if (!request) throw ApiError.notFound('Request not found');
  return request;
}

/** GET /requests/:id */
export async function getInboxItem(user, id) {
  const [request, shopName] = await Promise.all([findOwn(user, id), shopNameOf(user._id)]);
  const made = await madeDesignsFor([request]);
  return toInboxItem(request, shopName, made.get(String(request._id)));
}

/**
 * PATCH /requests/:id/status. Moves one step along TRANSITIONS and adds a timeline entry.
 * Accepting a custom request needs the agreed price and date. The change applies only if
 * the status is still the one the crocheter saw (two tabs can't both move it).
 */
export async function changeStatus(user, id, { status, note, price, agreedDate }) {
  const request = await findOwn(user, id);
  const allowed = TRANSITIONS[request.status] ?? [];

  const label = (value) => value.replace('_', ' ');
  if (request.status === status) {
    throw new ApiError(409, 'INVALID_TRANSITION', `This request is already ${label(status)}`);
  }
  if (!allowed.includes(status)) {
    throw new ApiError(
      409,
      'INVALID_TRANSITION',
      allowed.length
        ? `This request is ${label(request.status)}. Next it can be: ${allowed.map(label).join(' or ')}`
        : `This request is ${label(request.status)} and can't change any more`,
      { status: `Allowed: ${allowed.join(', ') || 'none'}` },
    );
  }

  const set = { status };
  const isCustomAccept = request.type === 'custom' && status === 'accepted';
  if (isCustomAccept) {
    const fields = {};
    if (price === undefined) fields.price = 'Enter the price you agreed in the chat';
    if (!agreedDate) fields.agreedDate = 'Enter the delivery date you agreed';
    if (Object.keys(fields).length) throw ApiError.validation(fields);
    set.price = price;
    set['custom.agreedDate'] = agreedDate;
  } else if (price !== undefined || agreedDate !== undefined) {
    throw ApiError.validation({
      [price !== undefined ? 'price' : 'agreedDate']:
        'Only set when accepting a custom request; design prices come from your shop',
    });
  }

  const { modifiedCount } = await Request.updateOne(
    { _id: request._id, crocheter: user._id, status: request.status },
    {
      $set: set,
      $push: { timeline: { status, by: 'crocheter', at: new Date(), ...(note ? { note } : {}) } },
    },
    { runValidators: true },
  );
  if (!modifiedCount) {
    throw ApiError.conflict('This request was just changed somewhere else. Refresh and try again');
  }
  return getInboxItem(user, id);
}

// ---------- row progress ----------

/** Rows can be ticked while the piece is being made. */
const PROGRESS_STATUSES = new Set(['accepted', 'paid', 'in_progress']);

/** "Head-R1": section title + row label, as stored in progress.completedRows. */
export const rowKey = (section, row) => `${section.title}-${row.label}`;

/** Totals for progress bars: overall and per section. Rows no longer in the pattern are ignored. */
function summarise(pattern, completedRows) {
  const done = new Set(completedRows);
  const sections = (pattern?.sections ?? []).map((section) => {
    const keys = section.rows.map((row) => rowKey(section, row));
    const finished = keys.filter((key) => done.has(key)).length;
    return {
      title: section.title,
      done: finished,
      total: keys.length,
      percent: keys.length ? Math.round((finished / keys.length) * 100) : 0,
    };
  });
  const valid = new Set(
    (pattern?.sections ?? []).flatMap((s) => s.rows.map((row) => rowKey(s, row))),
  );
  const total = valid.size;
  const kept = completedRows.filter((key) => valid.has(key));
  return {
    completedRows: kept,
    done: kept.length,
    total,
    percent: total ? Math.round((kept.length / total) * 100) : 0,
    sections,
  };
}

async function patternOf(request) {
  if (!request.design) return null;
  const design = await Design.findById(request.design._id ?? request.design)
    .select('pattern.sections.title pattern.sections.rows.label')
    .lean();
  return design?.pattern ?? null;
}

/** GET /requests/:id/progress */
export async function getProgress(user, id) {
  const request = await findOwn(user, id);
  return summarise(await patternOf(request), request.progress?.completedRows ?? []);
}

/**
 * PATCH /requests/:id/progress. { add, remove } tick and untick rows (taps from two devices
 * merge); { set } replaces the whole list (reset or offline sync). Labels must be rows of the
 * design's current pattern.
 */
export async function updateProgress(user, id, { add, remove, set }) {
  const request = await findOwn(user, id);
  if (!PROGRESS_STATUSES.has(request.status)) {
    throw new ApiError(
      409,
      'PROGRESS_CLOSED',
      'Rows can be ticked once the request is accepted and until it is shipped',
    );
  }
  const pattern = await patternOf(request);
  const valid = new Set(
    (pattern?.sections ?? []).flatMap((s) => s.rows.map((row) => rowKey(s, row))),
  );
  if (valid.size === 0) {
    throw new ApiError(409, 'NO_PATTERN', 'This request has no written pattern to track');
  }

  const fields = {};
  for (const [name, list] of Object.entries({ add, set })) {
    const unknown = (list ?? []).filter((key) => !valid.has(key));
    if (unknown.length) {
      fields[name] =
        `Not rows of this pattern: ${unknown.slice(0, 5).join(', ')}${unknown.length > 5 ? ', ...' : ''}`;
    }
  }
  if (Object.keys(fields).length) throw ApiError.validation(fields);

  const match = { _id: request._id, crocheter: user._id, status: { $in: [...PROGRESS_STATUSES] } };
  const updates = set
    ? [{ $set: { 'progress.completedRows': [...new Set(set)] } }]
    : [
        add?.length && { $addToSet: { 'progress.completedRows': { $each: add } } },
        remove?.length && { $pull: { 'progress.completedRows': { $in: remove } } },
      ].filter(Boolean);
  for (const update of updates) {
    const { matchedCount } = await Request.updateOne(match, update);
    if (!matchedCount)
      throw ApiError.conflict('This request was just changed. Refresh and try again');
  }

  const fresh = await Request.findById(request._id).select('progress').lean();
  return summarise(pattern, fresh.progress?.completedRows ?? []);
}
