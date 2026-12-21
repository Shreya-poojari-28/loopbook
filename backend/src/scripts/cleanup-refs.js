/**
 * npm run cleanup-refs
 * Deletes reference photos of custom orders that closed more than 60 days ago.
 * The API server also does this daily; use this for a one-off run or an external cron.
 */
import { connectDB, disconnectDB } from '../config/db.js';
import { loadEnv } from '../config/env.js';
import { cleanupOldRefs } from '../jobs/cleanupRefs.js';

const env = loadEnv();
try {
  await connectDB(env.MONGODB_URI, { dnsServers: env.DNS_SERVERS });
  const result = await cleanupOldRefs();
  console.log(
    `Checked ${result.checked} closed order(s): removed ${result.photos} photo(s) from ${result.cleaned}.` +
      (result.failed ? ` ${result.failed} could not be deleted and will be tried again.` : ''),
  );
  process.exitCode = result.failed ? 1 : 0;
} catch (err) {
  console.error(`Clean-up failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
