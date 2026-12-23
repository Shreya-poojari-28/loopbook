/**
 * npm run cleanup-uploads                Lists design photos that were uploaded over a day ago
 *                                        but never saved. Deletes nothing.
 * npm run cleanup-uploads -- --delete    Deletes them.
 * The API server also does this daily. Looks only in this environment's folder: loopbook/dev,
 * or loopbook/prod with NODE_ENV=production.
 */
import { connectDB, disconnectDB } from '../config/db.js';
import { loadEnv } from '../config/env.js';
import { cleanupUnsavedUploads } from '../jobs/cleanupUploads.js';

const env = loadEnv();
const dryRun = !process.argv.includes('--delete');
try {
  await connectDB(env.MONGODB_URI, { dnsServers: env.DNS_SERVERS });
  const { folder, checked, unused, photos, failed } = await cleanupUnsavedUploads({ dryRun });
  console.log(
    `${folder}/: ${checked} photo(s) over a day old, ${unused.length} not used by any design.`,
  );
  if (dryRun) {
    for (const id of unused) console.log(`  ${id}`);
    if (unused.length) console.log('Nothing was deleted. Add -- --delete to delete these.');
  } else {
    console.log(
      `Deleted ${photos}.` + (failed ? ` ${failed} could not be deleted; run it again.` : ''),
    );
  }
  process.exitCode = failed ? 1 : 0;
} catch (err) {
  console.error(`Clean-up failed: ${err.error?.message ?? err.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
