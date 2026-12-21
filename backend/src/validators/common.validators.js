import mongoose from 'mongoose';
import { z } from 'zod';

/** A MongoDB ObjectId in a URL param, e.g. /categories/:id */
export const objectId = z
  .string()
  .refine((value) => mongoose.isValidObjectId(value) && /^[a-f\d]{24}$/i.test(value), 'Invalid id');

export const idParams = z.object({ id: objectId });
