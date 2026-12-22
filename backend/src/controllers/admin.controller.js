import { listAdminActions, logAdminAction } from '../services/adminLog.service.js';
import { changeRole, listUsers } from '../services/adminUsers.service.js';
import { getDesignForEditing, listAdminDesigns } from '../services/design.service.js';
import { setHidden } from '../services/moderation.service.js';
import { getStats } from '../services/stats.service.js';
import { ok } from '../utils/respond.js';

/** GET /api/v1/admin/stats */
export async function stats(req, res) {
  ok(res, await getStats(req.query));
}

/** GET /api/v1/admin/users */
export async function users(req, res) {
  const { items, meta } = await listUsers(req.query);
  ok(res, items, { meta });
}

/** PATCH /api/v1/admin/users/:id/role */
export async function role(req, res) {
  const result = await changeRole(req.user, req.params.id, req.body.role);
  if (result.changed) {
    await logAdminAction(
      req.user,
      'user.role',
      { kind: 'user', id: result.user.id, label: result.user.email },
      `${result.from} → ${result.user.role}`,
    );
  }
  ok(res, result.user);
}

/** GET /api/v1/admin/designs */
export async function designs(req, res) {
  const { items, meta } = await listAdminDesigns(req.query);
  ok(res, items, { meta });
}

/** GET /api/v1/admin/designs/:id (for the design editor) */
export async function design(req, res) {
  ok(res, await getDesignForEditing(req.params.id));
}

/** PATCH /api/v1/admin/designs/:id/hide */
export async function hide(req, res) {
  const design = await setHidden(req.user, req.params.id, req.body);
  await logAdminAction(
    req.user,
    req.body.hidden ? 'design.hide' : 'design.unhide',
    { kind: 'design', id: design.id, label: design.title },
    req.body.reason,
  );
  ok(res, design);
}

/** GET /api/v1/admin/actions */
export async function actions(req, res) {
  const { items, meta } = await listAdminActions(req.query);
  ok(res, items, { meta });
}
