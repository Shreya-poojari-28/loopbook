import { getDesignPage, getMakeKit, listDesigns } from '../services/gallery.service.js';
import { listDesignShops } from '../services/shopList.service.js';
import { ok } from '../utils/respond.js';

/** GET /api/v1/designs */
export async function list(req, res) {
  const { items, meta } = await listDesigns(req.query);
  ok(res, items, { meta });
}

/** GET /api/v1/designs/:slug */
export async function show(req, res) {
  ok(res, await getDesignPage(req.params.slug, req.user));
}

/** GET /api/v1/designs/:slug/shops */
export async function shops(req, res) {
  ok(res, await listDesignShops(req.params.slug));
}

/** GET /api/v1/designs/:slug/kit */
export async function kit(req, res) {
  ok(res, await getMakeKit(req.params.slug, req.user));
}
