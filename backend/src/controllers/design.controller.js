import { logAdminAction } from '../services/adminLog.service.js';
import { createDesign, deleteDesign, updateDesign } from '../services/design.service.js';
import { created, ok } from '../utils/respond.js';

const target = (design) => ({ kind: 'design', id: design._id, label: design.title });

/** POST /api/v1/designs (admin) */
export async function create(req, res) {
  const design = await createDesign(req.user, req.body);
  await logAdminAction(req.user, 'design.create', target(design));
  created(res, design);
}

/** PATCH /api/v1/designs/:id (admin) */
export async function update(req, res) {
  const design = await updateDesign(req.params.id, req.body);
  await logAdminAction(req.user, 'design.update', target(design), Object.keys(req.body).join(', '));
  ok(res, design);
}

/** DELETE /api/v1/designs/:id (admin) */
export async function remove(req, res) {
  const design = await deleteDesign(req.params.id);
  await logAdminAction(req.user, 'design.delete', target(design));
  res.status(204).end();
}
