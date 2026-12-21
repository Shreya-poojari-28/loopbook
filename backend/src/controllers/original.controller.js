import {
  createMine,
  deleteMine,
  getMine,
  listMine,
  shareMine,
  updateMine,
} from '../services/original.service.js';
import { created, ok } from '../utils/respond.js';

/** GET /api/v1/designs/mine (crocheter) */
export async function list(req, res) {
  ok(res, await listMine(req.user));
}

/** GET /api/v1/designs/mine/:id (crocheter, own) */
export async function show(req, res) {
  ok(res, await getMine(req.user, req.params.id));
}

/** POST /api/v1/designs/mine (crocheter) */
export async function create(req, res) {
  created(res, await createMine(req.user, req.body));
}

/** PATCH /api/v1/designs/mine/:id (crocheter, own) */
export async function update(req, res) {
  ok(res, await updateMine(req.user, req.params.id, req.body));
}

/** DELETE /api/v1/designs/mine/:id (crocheter, own) */
export async function remove(req, res) {
  await deleteMine(req.user, req.params.id);
  res.status(204).end();
}

/** POST /api/v1/designs/mine/:id/share (crocheter, own) */
export async function share(req, res) {
  ok(res, await shareMine(req.user, req.params.id));
}
