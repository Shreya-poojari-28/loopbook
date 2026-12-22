import { Router } from 'express';

import {
  favourites,
  removeFavouriteDesign,
  saveFavouriteDesign,
} from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { favouriteParams, listFavouritesQuery } from '../validators/user.validators.js';

const router = Router();

// Any signed-in account can save designs (customers mostly; crocheters and admins too).
router.get('/me/favourites', requireAuth, validate({ query: listFavouritesQuery }), favourites);
router.post(
  '/me/favourites/:designId',
  requireAuth,
  validate({ params: favouriteParams }),
  saveFavouriteDesign,
);
router.delete(
  '/me/favourites/:designId',
  requireAuth,
  validate({ params: favouriteParams }),
  removeFavouriteDesign,
);

export default router;
