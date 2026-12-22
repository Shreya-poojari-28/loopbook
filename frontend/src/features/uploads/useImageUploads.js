import { useCallback, useEffect, useRef, useState } from 'react';
import { checkImageFile, uploadToCloudinary } from './cloudinaryUpload.js';
import { useGetUploadSignatureMutation } from './uploadsApi.js';

let nextKey = 0;

/**
 * Uploads in progress and failed ones. Finished uploads leave the list and go to `onUploaded`.
 * `room`: how many more photos may be added (saved photos already count against the limit).
 * Returns { items, addFiles, cancel, retry, dismiss, message }.
 */
export function useImageUploads({ room, onUploaded }) {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState(null); // about files that weren't added
  const [getSignature] = useGetUploadSignatureMutation();
  const controllers = useRef(new Map());
  const latest = useRef({ onUploaded, items });
  useEffect(() => {
    latest.current = { onUploaded, items };
  });

  const update = (key, changes) =>
    setItems((list) => list.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  const forget = (key) =>
    setItems((list) => {
      const item = list.find((i) => i.key === key);
      if (item) URL.revokeObjectURL(item.preview);
      return list.filter((i) => i.key !== key);
    });

  const start = useCallback(
    async (item) => {
      const controller = new AbortController();
      controllers.current.set(item.key, controller);
      update(item.key, { status: 'uploading', progress: 0, error: null });
      try {
        const signature = await getSignature().unwrap();
        if (controller.signal.aborted) return;
        const problem = checkImageFile(item.file, signature.maxBytes);
        if (problem) throw new Error(problem);
        const image = await uploadToCloudinary(item.file, signature, {
          signal: controller.signal,
          onProgress: (progress) => update(item.key, { progress }),
        });
        forget(item.key);
        latest.current.onUploaded({ url: image.url, publicId: image.publicId, alt: '' }, item.file);
      } catch (error) {
        if (error?.aborted || controller.signal.aborted) return;
        update(item.key, {
          status: 'error',
          error: error?.message ?? 'The photo couldn’t be uploaded. Try again.',
        });
      } finally {
        controllers.current.delete(item.key);
      }
    },
    [getSignature],
  );

  const addFiles = useCallback(
    (fileList) => {
      const files = [...(fileList ?? [])];
      if (!files.length) return;
      const free = Math.max(0, room - latest.current.items.length);
      const bad = [];
      const accepted = [];
      for (const file of files) {
        const problem = checkImageFile(file);
        if (problem) bad.push(`${file.name}: ${problem}`);
        else accepted.push(file);
      }
      const added = accepted.slice(0, free);
      const skipped = accepted.length - added.length;

      const notes = [...bad];
      if (skipped) {
        notes.push(
          free
            ? `Only ${free} more photo${free === 1 ? '' : 's'} fit, so ${skipped} ${skipped === 1 ? 'was' : 'were'} left out.`
            : 'There’s no room for more photos. Remove one first.',
        );
      }
      setMessage(notes.length ? notes.join(' ') : null);

      const newItems = added.map((file) => ({
        key: `upload-${(nextKey += 1)}`,
        file,
        name: file.name,
        preview: URL.createObjectURL(file),
        status: 'uploading',
        progress: 0,
        error: null,
      }));
      if (!newItems.length) return;
      setItems((list) => [...list, ...newItems]);
      newItems.forEach(start);
    },
    [room, start],
  );

  const cancel = useCallback((key) => {
    controllers.current.get(key)?.abort();
    forget(key);
  }, []);

  const retry = useCallback(
    (key) => {
      const item = latest.current.items.find((i) => i.key === key);
      if (item) start(item);
    },
    [start],
  );

  // Leaving the page stops uploads that are still running.
  useEffect(() => {
    const running = controllers.current;
    return () => {
      running.forEach((c) => c.abort());
      running.clear();
    };
  }, []);
  // ... and frees the previews.
  useEffect(() => () => latest.current.items.forEach((i) => URL.revokeObjectURL(i.preview)), []);

  return {
    items,
    addFiles,
    cancel,
    retry,
    dismiss: cancel,
    message,
    clearMessage: () => setMessage(null),
  };
}
