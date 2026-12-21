import mongoose from 'mongoose';

import { Category } from '../models/Category.js';
import { ApiError } from '../utils/ApiError.js';
import { slugify } from '../utils/slugify.js';

const notFound = () => ApiError.notFound('Category not found');

/** All categories in display order. */
export function listCategories() {
  return Category.find().sort({ order: 1, name: 1 });
}

/** Duplicate name or slug comes back from MongoDB as 11000 and becomes 409 in errorHandler. */
export async function createCategory({ name, slug, order }) {
  const finalSlug = slug ?? slugify(name);
  if (!finalSlug) {
    throw ApiError.validation({ slug: 'Could not make a slug from this name; please set one' });
  }
  try {
    return await Category.create({ name, slug: finalSlug, order });
  } catch (err) {
    // The slug was made from the name, so a clash means a category with this name exists;
    // report it on the field the admin actually typed.
    if (err?.code === 11000 && !slug) {
      throw ApiError.conflict('A category with this name already exists', {
        name: 'is already taken',
      });
    }
    throw err;
  }
}

export async function updateCategory(id, changes) {
  const category = await Category.findById(id);
  if (!category) throw notFound();

  for (const [key, value] of Object.entries(changes)) {
    if (value !== undefined) category[key] = value;
  }
  return category.save();
}

/**
 * Deletes a category no design uses. Reads the designs collection directly so this
 * works before the Design model exists (BE-14).
 */
export async function deleteCategory(id) {
  const category = await Category.findById(id);
  if (!category) throw notFound();

  const inUse = await mongoose.connection.collection('designs').countDocuments({
    category: category._id,
  });
  if (inUse > 0) {
    throw new ApiError(
      409,
      'CATEGORY_IN_USE',
      `${inUse} design${inUse === 1 ? ' uses' : 's use'} this category. Move them to another category first.`,
    );
  }

  await category.deleteOne();
  return category;
}
