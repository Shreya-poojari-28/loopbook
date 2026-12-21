import { CLOUDINARY_ROOT, getCloudinary } from '../config/cloudinary.js';
import { getEnv } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const REF_LIMITS = Object.freeze({ files: 3, bytes: 5 * 1024 * 1024 });

/** Customers' reference photos, apart from design images so they can be cleaned up later. */
export function refsFolder() {
  const { NODE_ENV } = getEnv();
  const env = NODE_ENV === 'production' ? 'prod' : NODE_ENV === 'test' ? 'test' : 'dev';
  return `${CLOUDINARY_ROOT}/refs/${env}`;
}

/** The real file type from its first bytes (the name and claimed type can't be trusted). */
export function sniffImage(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'png';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('latin1', 0, 4) === 'RIFF' &&
    buffer.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

/** Throws a field error for any photo that isn't a jpg, png or webp. */
export function checkPhotos(files) {
  const fields = {};
  files.forEach((file, i) => {
    if (!sniffImage(file.buffer)) {
      fields[`photos.${i}`] = `${file.originalname || 'This file'} is not a jpg, png or webp image`;
    }
  });
  if (Object.keys(fields).length) throw ApiError.validation(fields);
}

function uploadOne(file) {
  return new Promise((resolve, reject) => {
    const stream = getCloudinary().uploader.upload_stream(
      { folder: refsFolder(), resource_type: 'image', allowed_formats: ['jpg', 'png', 'webp'] },
      (err, result) =>
        err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id }),
    );
    stream.end(file.buffer);
  });
}

/**
 * Uploads checked photos to Cloudinary. All or nothing: if one fails, the others are
 * deleted and the customer is asked to try again.
 */
export async function uploadRefs(files) {
  const results = await Promise.allSettled(files.map(uploadOne));
  const done = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  if (done.length === files.length) return done;

  const failure = results.find((r) => r.status === 'rejected').reason;
  console.error(`[refs] upload failed: ${failure?.error?.message ?? failure?.message}`);
  await deleteRefs(done.map((d) => d.publicId));
  throw new ApiError(502, 'UPLOAD_FAILED', 'Your photos could not be uploaded. Please try again');
}

/** Removes reference photos (only ever inside loopbook/refs/). Never throws. */
export async function deleteRefs(publicIds) {
  const ours = publicIds.filter((id) => id?.startsWith(`${CLOUDINARY_ROOT}/refs/`));
  if (!ours.length) return;
  try {
    await getCloudinary().api.delete_resources(ours, { resource_type: 'image', invalidate: true });
  } catch (err) {
    console.error(
      `[refs] clean-up failed for ${ours.join(', ')}: ${err.error?.message ?? err.message}`,
    );
  }
}
