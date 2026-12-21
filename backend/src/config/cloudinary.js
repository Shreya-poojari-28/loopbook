import { v2 as cloudinary } from 'cloudinary';

import { getEnv } from './env.js';

/**
 * Everything Loopbook stores lives under this folder. The Cloudinary account may be
 * shared with other projects, so the API never accepts or deletes images outside it.
 */
export const CLOUDINARY_ROOT = 'loopbook';

/** Design images per environment: loopbook/dev, loopbook/test, loopbook/prod. */
export function designFolder() {
  const { NODE_ENV } = getEnv();
  return `${CLOUDINARY_ROOT}/${NODE_ENV === 'production' ? 'prod' : NODE_ENV === 'test' ? 'test' : 'dev'}`;
}

let configured = false;

/** The Cloudinary SDK, configured from env on first use. */
export function getCloudinary() {
  if (!configured) {
    const env = getEnv();
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

/** True for public ids inside the Loopbook folder, e.g. "loopbook/dev/abc123". */
export function isLoopbookPublicId(publicId) {
  return typeof publicId === 'string' && publicId.startsWith(`${CLOUDINARY_ROOT}/`);
}

/** True when the URL is an image in this account's Loopbook folder with that public id. */
export function isLoopbookImage({ url, publicId }) {
  if (!isLoopbookPublicId(publicId) || publicId.includes('..')) return false;
  const prefix = `https://res.cloudinary.com/${getEnv().CLOUDINARY_CLOUD_NAME}/image/upload/`;
  if (typeof url !== 'string' || !url.startsWith(prefix)) return false;
  // Path after /upload/ is optional transformations and version, then the public id + extension.
  return new RegExp(`/${publicId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.[a-z0-9]+$`, 'i').test(
    url,
  );
}
