import { designFolder, getCloudinary, isLoopbookPublicId } from '../config/cloudinary.js';
import { getEnv } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const UPLOAD_FORMATS = Object.freeze(['jpg', 'png', 'webp']);
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Parameters for one direct browser → Cloudinary upload. Cloudinary rejects the upload
 * unless folder and allowed_formats are sent exactly as signed, and rejects signatures
 * older than an hour. File size can't be signed, so the browser checks maxBytes and
 * verifyUploadedImages() checks it again when the image is saved on a design.
 */
export function createUploadSignature() {
  const env = getEnv();
  const cloudinary = getCloudinary();
  const params = {
    timestamp: Math.round(Date.now() / 1000),
    folder: designFolder(),
    allowed_formats: UPLOAD_FORMATS.join(','),
  };
  const signature = cloudinary.utils.api_sign_request(params, env.CLOUDINARY_API_SECRET);
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY, // public: identifies the account, can't sign anything
    timestamp: params.timestamp,
    signature,
    folder: params.folder,
    allowedFormats: params.allowed_formats,
    maxBytes: UPLOAD_MAX_BYTES,
  };
}

/**
 * Asks Cloudinary about each image and refuses ones that don't exist, aren't
 * jpg/png/webp or are over 5 MB. Images already on the design (`known`) are skipped.
 * Errors are reported by position in the list, e.g. "images.2".
 * @param {{ publicId: string }[]} images
 * @param {Set<string>} [known] public ids already checked when they were first saved
 */
export async function verifyUploadedImages(images, known = new Set()) {
  const cloudinary = getCloudinary();
  const fields = {};
  await Promise.all(
    images.map(async ({ publicId }, i) => {
      if (known.has(publicId)) return;
      const key = `images.${i}`;
      if (!isLoopbookPublicId(publicId)) {
        fields[key] = 'Upload images through Loopbook';
        return;
      }
      let info;
      try {
        info = await cloudinary.api.resource(publicId, { resource_type: 'image' });
      } catch (err) {
        if (err.error?.http_code === 404) {
          fields[key] = 'This image was not found. Upload it again';
          return;
        }
        throw err;
      }
      if (!UPLOAD_FORMATS.includes(info.format)) {
        fields[key] = `Use ${UPLOAD_FORMATS.join(', ')} images`;
      } else if (info.bytes > UPLOAD_MAX_BYTES) {
        fields[key] = 'Images can be at most 5 MB';
      }
    }),
  );
  if (Object.keys(fields).length) throw ApiError.validation(fields);
}
