import { z } from 'zod';

import { objectId } from './common.validators.js';
import { PAGE_SIZE } from './design.validators.js';

const emptyToUndefined = (value) => (value === '' ? undefined : value);

export const favouriteParams = z.object({ designId: objectId });

export const listFavouritesQuery = z.object({
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1000).default(1)),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(PAGE_SIZE.max).default(PAGE_SIZE.default),
  ),
});
