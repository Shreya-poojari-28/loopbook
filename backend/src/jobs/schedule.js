const DAY_MS = 86_400_000;

/**
 * Runs a clean-up job shortly after start-up, then every `everyMs`. Errors are logged, never
 * thrown. The job returns { photos, failed }: how many it deleted and couldn't delete.
 * Returns a stop function.
 */
export function scheduleCleanup(name, job, { everyMs = DAY_MS } = {}) {
  const run = async () => {
    try {
      const result = await job();
      if (result.photos || result.failed) console.log(`[${name}]`, result);
    } catch (err) {
      // Cloudinary's errors carry their message one level down.
      console.error(`[${name}] run failed: ${err.error?.message ?? err.message}`);
    }
  };
  const first = setTimeout(run, 30_000).unref(); // after start-up settles
  const timer = setInterval(run, everyMs).unref();
  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}
