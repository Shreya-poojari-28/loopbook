import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeXhr } from '@/test/fakeXhr.js';
import { checkImageFile, uploadToCloudinary } from './cloudinaryUpload.js';

const file = (name, type, size = 1000) => {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

const SIGNATURE = {
  uploadUrl: 'https://api.cloudinary.com/v1_1/demo/image/upload',
  apiKey: 'key',
  timestamp: 1700000000,
  signature: 'sig',
  folder: 'loopbook/test',
  allowedFormats: 'jpg,png,webp',
  maxBytes: 5 * 1024 * 1024,
};

describe('checkImageFile', () => {
  it('takes JPG, PNG and WebP up to 5 MB', () => {
    expect(checkImageFile(file('a.jpg', 'image/jpeg'))).toBeNull();
    expect(checkImageFile(file('a.png', 'image/png'))).toBeNull();
    expect(checkImageFile(file('a.webp', 'image/webp'))).toBeNull();
    // Some systems leave the type empty; the name decides then.
    expect(checkImageFile(file('a.JPEG', ''))).toBeNull();
  });

  it('explains what is wrong', () => {
    expect(checkImageFile(file('a.gif', 'image/gif'))).toBe('Use a JPG, PNG or WebP photo.');
    expect(checkImageFile(file('IMG_1.HEIC', 'image/heic'))).toMatch(/HEIC/);
    expect(checkImageFile(file('big.jpg', 'image/jpeg', 7.4 * 1024 * 1024))).toBe(
      'This photo is 7.4 MB. The most is 5.0 MB.',
    );
  });
});

describe('uploadToCloudinary', () => {
  beforeEach(() => FakeXhr.install(vi));

  it('sends the signed fields and reports progress', async () => {
    const onProgress = vi.fn();
    const promise = uploadToCloudinary(file('a.jpg', 'image/jpeg'), SIGNATURE, { onProgress });
    const [xhr] = FakeXhr.requests;
    expect(xhr.method).toBe('POST');
    expect(xhr.url).toBe(SIGNATURE.uploadUrl);
    expect(Object.fromEntries([...xhr.body.entries()].filter(([k]) => k !== 'file'))).toEqual({
      api_key: 'key',
      timestamp: '1700000000',
      signature: 'sig',
      folder: 'loopbook/test',
      allowed_formats: 'jpg,png,webp',
    });
    expect(xhr.body.get('file').name).toBe('a.jpg');

    xhr.progress(30, 60);
    expect(onProgress).toHaveBeenLastCalledWith(50);
    xhr.respond(200, {
      secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/loopbook/test/abc.jpg',
      public_id: 'loopbook/test/abc',
      width: 800,
      height: 600,
    });
    await expect(promise).resolves.toEqual({
      url: 'https://res.cloudinary.com/demo/image/upload/v1/loopbook/test/abc.jpg',
      publicId: 'loopbook/test/abc',
      width: 800,
      height: 600,
    });
  });

  it('turns Cloudinary errors into plain messages', async () => {
    const formatError = uploadToCloudinary(file('a.jpg', 'image/jpeg'), SIGNATURE);
    FakeXhr.requests[0].respond(400, { error: { message: 'Image file format svg not allowed' } });
    await expect(formatError).rejects.toThrow('Use a JPG, PNG or WebP photo.');

    const offline = uploadToCloudinary(file('a.jpg', 'image/jpeg'), SIGNATURE);
    FakeXhr.requests[1].onerror();
    await expect(offline).rejects.toThrow(/No connection/);
  });

  it('can be cancelled', async () => {
    const controller = new AbortController();
    const promise = uploadToCloudinary(file('a.jpg', 'image/jpeg'), SIGNATURE, {
      signal: controller.signal,
    });
    controller.abort();
    await expect(promise).rejects.toMatchObject({ aborted: true });
    expect(FakeXhr.requests[0].aborted).toBe(true);
  });
});
