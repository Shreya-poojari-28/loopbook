import { CrocheterProfile } from '../models/CrocheterProfile.js';
import { Request } from '../models/Request.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

/** Statuses where a crocheter still owes the customer something. */
const OPEN_STATUSES = ['sent', 'accepted', 'paid', 'in_progress', 'shipped'];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** GET /admin/users: search by name or email, filter by role, newest first. */
export async function listUsers({ q, role, page, limit }) {
  const filter = {
    ...(role ? { role } : {}),
    ...(q
      ? {
          $or: [
            { name: new RegExp(escapeRegex(q), 'i') },
            { email: new RegExp(escapeRegex(q), 'i') },
          ],
        }
      : {}),
  };
  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name email role createdAt')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  const shops = new Map(
    (
      await CrocheterProfile.find({ user: { $in: users.map((u) => u._id) } })
        .select('user handle')
        .lean()
    ).map((p) => [String(p.user), p.handle]),
  );

  return {
    items: users.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      joinedAt: u.createdAt,
      shop: shops.get(String(u._id)) ?? null,
      // Admin accounts are made and removed with the create-admin script only.
      canChangeRole: u.role !== 'admin',
    })),
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

/**
 * PATCH /admin/users/:id/role: customer ↔ crocheter. Nobody becomes or stops being an admin
 * through the API. A crocheter with open orders can't be demoted (their customers are
 * waiting); once demoted, their shop is closed but kept, so promoting them again reopens it.
 */
export async function changeRole(admin, id, role) {
  const user = await User.findById(id).select('name email role').lean();
  if (!user) throw ApiError.notFound('User not found');
  if (String(user._id) === String(admin._id) || user.role === 'admin') {
    throw ApiError.forbidden('Admin accounts are managed with the create-admin script');
  }
  if (user.role === role) {
    return { user: toUser(user), changed: false };
  }

  if (user.role === 'crocheter') {
    const open = await Request.countDocuments({
      crocheter: user._id,
      status: { $in: OPEN_STATUSES },
    });
    if (open) {
      throw new ApiError(
        409,
        'OPEN_REQUESTS',
        `${user.name} has ${open} open order${open === 1 ? '' : 's'}. They need to finish or cancel ${open === 1 ? 'it' : 'them'} first.`,
      );
    }
  }

  const updated = await User.findOneAndUpdate(
    { _id: user._id, role: user.role },
    { $set: { role } },
    { returnDocument: 'after', projection: { name: 1, email: 1, role: 1 } },
  ).lean();
  if (!updated) throw new ApiError(409, 'CHANGED', 'This user just changed. Reload and try again.');
  return { user: toUser(updated), changed: true, from: user.role };
}

function toUser(u) {
  return { id: String(u._id), name: u.name, email: u.email, role: u.role };
}
