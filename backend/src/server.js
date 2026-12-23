import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { loadEnv } from './config/env.js';
import { cleanupOldRefs } from './jobs/cleanupRefs.js';
import { cleanupUnsavedUploads } from './jobs/cleanupUploads.js';
import { scheduleCleanup } from './jobs/schedule.js';

const SHUTDOWN_TIMEOUT_MS = 10000;

async function start() {
  // Stops the process with a clear message if any required variable is missing or invalid.
  const env = loadEnv();

  try {
    await connectDB(env.MONGODB_URI, { dnsServers: env.DNS_SERVERS });
  } catch (err) {
    console.error(`${err.message}\nCheck MONGODB_URI and Atlas Network Access (IP allow-list).`);
    process.exit(1);
  }

  const app = createApp({
    clientUrls: env.CLIENT_URL,
    allowDeployPreviews: env.ALLOW_DEPLOY_PREVIEWS,
    trustProxy: env.NODE_ENV === 'production',
    // The hidden admin routes are documented only outside production.
    docsIncludeHidden: env.NODE_ENV !== 'production',
  });
  const server = app.listen(env.PORT, () => {
    console.log(`Loopbook API (${env.NODE_ENV}) listening on http://localhost:${env.PORT}`);
  });

  // Deletes photos nobody needs any more: shortly after start, then daily.
  const stopCleanups =
    env.NODE_ENV === 'test'
      ? []
      : [
          scheduleCleanup('cleanup-refs', cleanupOldRefs),
          scheduleCleanup('cleanup-uploads', cleanupUnsavedUploads),
        ];

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    for (const stop of stopCleanups) stop();
    console.log(`${signal} received, shutting down`);

    // Force exit if open connections keep the server from closing.
    setTimeout(() => {
      console.error('Shutdown took too long, forcing exit');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();

    try {
      await new Promise((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error(`Error during shutdown: ${err.message}`);
      process.exit(1);
    }
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
