import { checkPhotos } from '../services/refs.service.js';
import {
  createCustomRequest,
  createDesignRequest,
  getTracking,
  listMine,
} from '../services/request.service.js';
import { created, ok } from '../utils/respond.js';

/** POST /api/v1/shops/:handle/requests (public). 200 instead of 201 for a double-click resend. */
export async function sendRequest(req, res) {
  const { confirmation, duplicate } = await createDesignRequest(
    req.params.handle,
    req.body,
    req.user,
  );
  (duplicate ? ok : created)(res, confirmation);
}

/** GET /api/v1/requests/mine (signed in). Personal details: never cached, like tracking. */
export async function mine(req, res) {
  res.set('Cache-Control', 'no-store');
  const { items, meta } = await listMine(req.user, req.query);
  ok(res, items, { meta });
}

/** GET /api/v1/track/:code (public). Personal details: never cached by browsers or proxies. */
export async function track(req, res) {
  res.set('Cache-Control', 'no-store');
  ok(res, await getTracking(req.params.code));
}

/** POST /api/v1/shops/:handle/custom-requests (public, multipart with up to 3 photos) */
export async function sendCustomRequest(req, res) {
  checkPhotos(req.files);
  const { confirmation, duplicate } = await createCustomRequest(
    req.params.handle,
    req.body,
    req.files,
    req.user,
  );
  (duplicate ? ok : created)(res, confirmation);
}
