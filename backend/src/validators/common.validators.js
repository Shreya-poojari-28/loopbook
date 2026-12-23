import mongoose from 'mongoose';
import { z } from 'zod';

/** A MongoDB ObjectId in a URL param, e.g. /categories/:id */
export const objectId = z
  .string()
  .refine((value) => mongoose.isValidObjectId(value) && /^[a-f\d]{24}$/i.test(value), 'Invalid id');

export const idParams = z.object({ id: objectId });

const emptyToUndefined = (value) => (value === '' ? undefined : value);

/** ?page= and ?limit= for a paged list. */
export const pageQuery = ({ default: size, max }) => ({
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1000).default(1)),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(max).default(size)),
});
