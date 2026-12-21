import mongoose from 'mongoose';

import { Category } from '../models/Category.js';
import { Design } from '../models/Design.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { toDesignFields } from '../validators/design.validators.js';

import { deleteImages } from './media.service.js';
import { verifyUploadedImages } from './upload.service.js';

const slugTaken = () =>
  ApiError.conflict('That slug is already used', { slug: 'is already taken' });

async function assertCategoryExists(categoryId) {
  if (!(await Category.exists({ _id: categoryId }))) {
    throw ApiError.validation({ category: 'No such category' });
  }
}

/** Saves, turning a duplicate-slug error into a clear 409. */
async function saveDesign(design) {
  try {
    return await design.save();
  } catch (err) {
    if (err?.code === 11000) throw slugTaken();
    throw err;
  }
}

/** A library design (admin upload). Crocheters' originals are theirs; admins hide them instead. */
async function findLibraryDesign(id) {
  const design = await Design.findById(id);
  if (!design) throw ApiError.notFound('Design not found');
  if (design.owner) {
    throw ApiError.forbidden(
      "This is a crocheter's original design. Hide it instead of editing it.",
    );
  }
  return design;
}

/**
 * GET /admin/designs/:id: everything the design editor needs, in the stored shape
 * (video.youtubeId, chapters in seconds). Any status, library designs and originals alike;
 * the editor itself refuses to edit originals, as PATCH /designs/:id does.
 */
export async function getDesignForEditing(id) {
  const design = await Design.findById(id).populate('owner', 'name');
  if (!design) throw ApiError.notFound('Design not found');
  return design;
}

/** POST /designs: a new library design. The slug comes from the title unless one is given. */
export async function createDesign(admin, body) {
  return buildDesign(body, { createdBy: admin._id, owner: null });
}

/** Checks and saves a new design. `extra` sets who made it (owner null = library design). */
export async function buildDesign(body, extra) {
  const fields = toDesignFields(body);
  await assertCategoryExists(fields.category);
  await verifyUploadedImages(fields.images ?? []);

  for (const key of ['video', 'credit']) if (fields[key] === null) delete fields[key];
  const slug = fields.slug ?? (await Design.uniqueSlug(fields.title));

  return saveDesign(new Design({ ...fields, ...extra, slug }));
}

/**
 * PATCH /designs/:id. Only the fields sent change; null removes video / credit.
 * Renaming keeps the slug (links keep working) unless a new slug is sent.
 * Images taken out of the list are deleted from Cloudinary after the save.
 */
export async function updateDesign(id, body) {
  const design = await findLibraryDesign(id);
  if (body.status === 'hidden') {
    throw ApiError.validation({ status: 'Use Hide to take a design down (it needs a reason)' });
  }
  if (body.status && design.status === 'hidden') {
    throw ApiError.validation({ status: 'This design is hidden. Unhide it first.' });
  }
  return applyDesignUpdate(design, body);
}

/**
 * Applies a validated PATCH body to a design (library or original) and saves it.
 * Only the fields sent change; null removes video / credit. New images are checked with
 * Cloudinary; images taken out of the list are deleted after the save.
 */
export async function applyDesignUpdate(design, body) {
  const fields = toDesignFields(body);
  if (fields.category) await assertCategoryExists(fields.category);

  const oldImageIds = design.images.map((img) => img.publicId);
  if (fields.images) await verifyUploadedImages(fields.images, new Set(oldImageIds));
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) design.set(key, value === null ? undefined : value);
  }
  await saveDesign(design);

  if (fields.images) {
    const kept = new Set(design.images.map((img) => img.publicId));
    await deleteImages(oldImageIds.filter((publicId) => !kept.has(publicId)));
  }
  return design;
}

/**
 * DELETE /designs/:id. Refused while orders or shops use the design (deleting would
 * break tracking pages and shops); hide it instead. Removes its images from Cloudinary
 * and from everyone's favourites. Reads requests / shops collections directly so this
 * works before those models exist.
 */
export async function deleteDesign(id) {
  const design = await findLibraryDesign(id);
  await removeDesign(design);
  return design;
}

/**
 * Deletes a design unless orders or (other) shops use it. `ownShopUser`: the owner's own shop
 * offering doesn't count and is removed with the design.
 */
export async function removeDesign(
  design,
  { ownShopUser, inUseHint = 'Hide it instead of deleting it.' } = {},
) {
  const { db } = mongoose.connection;
  const [requests, shops] = await Promise.all([
    db.collection('requests').countDocuments({ design: design._id }),
    db.collection('crocheterprofiles').countDocuments({
      'offerings.design': design._id,
      ...(ownShopUser ? { user: { $ne: ownShopUser } } : {}),
    }),
  ]);
  if (requests || shops) {
    const parts = [
      requests && `${requests} order${requests === 1 ? '' : 's'}`,
      shops && `${shops} shop${shops === 1 ? '' : 's'}`,
    ].filter(Boolean);
    throw new ApiError(
      409,
      'DESIGN_IN_USE',
      `${parts.join(' and ')} ${requests + shops === 1 ? 'uses' : 'use'} this design. ${inUseHint}`,
    );
  }

  await design.deleteOne();
  await Promise.all([
    User.updateMany({ favourites: design._id }, { $pull: { favourites: design._id } }),
    ownShopUser &&
      db
        .collection('crocheterprofiles')
        .updateOne({ user: ownShopUser }, { $pull: { offerings: { design: design._id } } }),
  ]);
  return deleteImages(design.images.map((img) => img.publicId));
}
