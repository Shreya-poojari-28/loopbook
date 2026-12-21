import {
  changeStatus,
  getInboxItem,
  getProgress,
  listInbox,
  updateProgress,
} from '../services/inbox.service.js';
import { designFromRequest } from '../services/original.service.js';
import { created, ok } from '../utils/respond.js';

/** GET /api/v1/requests/inbox (crocheter) */
export async function inbox(req, res) {
  const { items, meta } = await listInbox(req.user, req.query);
  ok(res, items, { meta });
}

/** GET /api/v1/requests/:id (crocheter, own) */
export async function show(req, res) {
  ok(res, await getInboxItem(req.user, req.params.id));
}

/** PATCH /api/v1/requests/:id/status (crocheter, own) */
export async function updateStatus(req, res) {
  ok(res, await changeStatus(req.user, req.params.id, req.body));
}

/** GET /api/v1/requests/:id/progress (crocheter, own) */
export async function progress(req, res) {
  ok(res, await getProgress(req.user, req.params.id));
}

/** PATCH /api/v1/requests/:id/progress (crocheter, own) */
export async function saveProgress(req, res) {
  ok(res, await updateProgress(req.user, req.params.id, req.body));
}

/** POST /api/v1/requests/:id/to-design (crocheter, own finished custom order) */
export async function toDesign(req, res) {
  created(res, await designFromRequest(req.user, req.params.id, req.body));
}
