import { AdminAction } from '../models/AdminAction.js';

/**
 * Records an admin action. Called after the action has succeeded; a logging failure is
 * reported but never undoes or fails the action itself.
 */
export async function logAdminAction(admin, action, target, note) {
  try {
    await AdminAction.create({
      admin: admin._id,
      action,
      target: { kind: target.kind, id: target.id, label: target.label?.slice(0, 200) },
      note: note?.slice(0, 500),
    });
  } catch (err) {
    console.error('[admin-log] could not record', action, err.message);
  }
}

/** GET /admin/actions: newest first, filterable by action, admin or target. */
export async function listAdminActions({ action, target, page, limit }) {
  const filter = {
    ...(action ? { action } : {}),
    ...(target ? { 'target.id': target } : {}),
  };
  const [items, total] = await Promise.all([
    AdminAction.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('admin', 'name')
      .lean(),
    AdminAction.countDocuments(filter),
  ]);
  return {
    items: items.map((a) => ({
      id: String(a._id),
      action: a.action,
      admin: a.admin ? { id: String(a.admin._id), name: a.admin.name } : null,
      target: { kind: a.target.kind, id: String(a.target.id), label: a.target.label ?? null },
      note: a.note ?? null,
      at: a.createdAt,
    })),
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}
