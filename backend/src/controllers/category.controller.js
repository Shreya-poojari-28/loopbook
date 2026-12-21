import { logAdminAction } from '../services/adminLog.service.js';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/category.service.js';
import { created, ok } from '../utils/respond.js';

const target = (category) => ({ kind: 'category', id: category._id, label: category.name });

/** GET /api/v1/categories (public) */
export async function list(req, res) {
  ok(res, await listCategories());
}

/** POST /api/v1/categories (admin) */
export async function create(req, res) {
  const category = await createCategory(req.body);
  await logAdminAction(req.user, 'category.create', target(category));
  created(res, category);
}

/** PATCH /api/v1/categories/:id (admin) */
export async function update(req, res) {
  const category = await updateCategory(req.params.id, req.body);
  await logAdminAction(req.user, 'category.update', target(category));
  ok(res, category);
}

/** DELETE /api/v1/categories/:id (admin) */
export async function remove(req, res) {
  const category = await deleteCategory(req.params.id);
  await logAdminAction(req.user, 'category.delete', target(category));
  res.status(204).end();
}
