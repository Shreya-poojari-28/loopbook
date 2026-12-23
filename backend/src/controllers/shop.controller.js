import { getMyShop, getShop, setMyOfferings, updateMyShop } from '../services/shop.service.js';
import { listShops } from '../services/shopList.service.js';
import { ok } from '../utils/respond.js';

/** GET /api/v1/shops (public) */
export async function list(req, res) {
  const { items, meta } = await listShops(req.query);
  ok(res, items, { meta });
}

/** GET /api/v1/shops/me (crocheter) */
export async function mine(req, res) {
  ok(res, await getMyShop(req.user));
}

/** PATCH /api/v1/shops/me (crocheter) */
export async function updateMine(req, res) {
  ok(res, await updateMyShop(req.user, req.body));
}

/** GET /api/v1/shops/:handle (public) */
export async function show(req, res) {
  ok(res, await getShop(req.params.handle));
}

/** PUT /api/v1/shops/me/offerings (crocheter) */
export async function putOfferings(req, res) {
  ok(res, await setMyOfferings(req.user, req.body.offerings));
}
