const UPLOAD = '/image/upload/';

/**
 * A Cloudinary image at a given width, in the best format the browser takes (WebP/AVIF).
 * Other URLs come back unchanged.
 */
export function imageUrl(url, { width, height, crop = 'fill' } = {}) {
  if (!url?.includes('res.cloudinary.com') || !url.includes(UPLOAD)) return url;
  const t = [
    'f_auto',
    'q_auto',
    width && `w_${width}`,
    height && `h_${height}`,
    (width || height) && `c_${crop}`,
  ]
    .filter(Boolean)
    .join(',');
  return url.replace(UPLOAD, `${UPLOAD}${t}/`);
}

/** `srcSet` for widths, keeping the aspect ratio (height = width × ratio). */
export function imageSrcSet(url, widths, ratio) {
  if (!url?.includes('res.cloudinary.com')) return undefined;
  return widths
    .map(
      (w) =>
        `${imageUrl(url, { width: w, height: ratio ? Math.round(w * ratio) : undefined })} ${w}w`,
    )
    .join(', ');
}
