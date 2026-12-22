/** Direct browser → Cloudinary uploads, signed by our API (POST /uploads/signature). */

export const IMAGE_TYPES = Object.freeze(['image/jpeg', 'image/png', 'image/webp']);
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EXTENSIONS = /\.(jpe?g|png|webp)$/i;

const megabytes = (bytes) =>
  `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;

/** Why a file can't be uploaded, or null if it's fine. */
export function checkImageFile(file, maxBytes = MAX_IMAGE_BYTES) {
  const typeOk = IMAGE_TYPES.includes(file.type) || (!file.type && EXTENSIONS.test(file.name));
  if (!typeOk) {
    return /\.hei[cf]$/i.test(file.name) || /hei[cf]/i.test(file.type)
      ? 'iPhone HEIC photos can’t be used. Export it as JPG first.'
      : 'Use a JPG, PNG or WebP photo.';
  }
  if (file.size > maxBytes) {
    return `This photo is ${megabytes(file.size)}. The most is ${megabytes(maxBytes)}.`;
  }
  return null;
}

export class UploadError extends Error {
  constructor(message, { aborted = false } = {}) {
    super(message);
    this.name = 'UploadError';
    this.aborted = aborted;
  }
}

/**
 * Sends one file to Cloudinary with a signature from our API.
 * Resolves to `{ url, publicId, width, height }`; rejects with an UploadError
 * (`aborted: true` when `signal` cancels it).
 * XMLHttpRequest rather than fetch, because only XHR reports upload progress.
 */
export function uploadToCloudinary(file, signature, { onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new UploadError('Upload cancelled', { aborted: true }));
      return;
    }
    const body = new FormData();
    body.append('file', file);
    body.append('api_key', signature.apiKey);
    body.append('timestamp', String(signature.timestamp));
    body.append('signature', signature.signature);
    body.append('folder', signature.folder);
    body.append('allowed_formats', signature.allowedFormats);

    const xhr = new XMLHttpRequest();
    const onAbort = () => xhr.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    const done = () => signal?.removeEventListener('abort', onAbort);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      done();
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // handled below
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url && data?.public_id) {
        resolve({
          url: data.secure_url,
          publicId: data.public_id,
          width: data.width,
          height: data.height,
        });
        return;
      }
      const reason = data?.error?.message ?? '';
      reject(
        new UploadError(
          /format/i.test(reason)
            ? 'Use a JPG, PNG or WebP photo.'
            : /stale|expired/i.test(reason)
              ? 'The upload took too long. Try again.'
              : 'The photo couldn’t be uploaded. Try again.',
        ),
      );
    };
    xhr.onerror = () => {
      done();
      reject(
        new UploadError('No connection to the photo service. Check your internet and try again.'),
      );
    };
    xhr.onabort = () => {
      done();
      reject(new UploadError('Upload cancelled', { aborted: true }));
    };
    xhr.open('POST', signature.uploadUrl);
    xhr.send(body);
  });
}
