import { getCloudinary, isLoopbookPublicId } from '../config/cloudinary.js';

/**
 * Deletes images from Cloudinary. Only public ids under the Loopbook folder are
 * touched; anything else is skipped and logged. Never throws: the database change
 * that led here has already happened, so a failed clean-up is logged, not reported.
 * @returns {Promise<{ deleted: string[], skipped: string[], failed: string[] }>}
 */
export async function deleteImages(publicIds) {
  const unique = [...new Set(publicIds.filter(Boolean))];
  const ours = unique.filter(isLoopbookPublicId);
  const skipped = unique.filter((id) => !isLoopbookPublicId(id));
  if (skipped.length)
    console.warn(`[media] not deleting images outside loopbook/: ${skipped.join(', ')}`);
  if (ours.length === 0) return { deleted: [], skipped, failed: [] };

  try {
    const { deleted = {} } = await getCloudinary().api.delete_resources(ours, {
      resource_type: 'image',
      invalidate: true,
    });
    const done = ours.filter((id) => deleted[id] === 'deleted' || deleted[id] === 'not_found');
    const failed = ours.filter((id) => !done.includes(id));
    if (failed.length) console.error(`[media] could not delete: ${failed.join(', ')}`);
    return { deleted: done, skipped, failed };
  } catch (err) {
    console.error(
      `[media] delete failed for ${ours.join(', ')}: ${err.error?.message ?? err.message}`,
    );
    return { deleted: [], skipped, failed: ours };
  }
}
