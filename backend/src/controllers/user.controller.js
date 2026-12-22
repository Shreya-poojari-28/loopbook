import { listFavourites, removeFavourite, saveFavourite } from '../services/favourite.service.js';
import { ok } from '../utils/respond.js';

/** GET /api/v1/users/me/favourites */
export async function favourites(req, res) {
  const { items, meta } = await listFavourites(req.user, req.query);
  ok(res, items, { meta });
}

/** POST /api/v1/users/me/favourites/:designId */
export async function saveFavouriteDesign(req, res) {
  ok(res, await saveFavourite(req.user, req.params.designId));
}

/** DELETE /api/v1/users/me/favourites/:designId */
export async function removeFavouriteDesign(req, res) {
  ok(res, await removeFavourite(req.user, req.params.designId));
}
