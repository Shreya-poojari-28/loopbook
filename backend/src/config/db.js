import dns from 'node:dns';

import mongoose from 'mongoose';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Hides the user name and password in a connection string before logging it. */
export function redactUri(uri) {
  return uri.replace(/\/\/[^@/]+@/, '//***:***@');
}

let listenersAdded = false;
let closing = false;

function addConnectionListeners() {
  if (listenersAdded) return;
  listenersAdded = true;

  const { connection } = mongoose;
  connection.on('disconnected', () => {
    if (!closing) console.warn('[db] disconnected, the driver will keep trying to reconnect');
  });
  connection.on('reconnected', () => console.log('[db] reconnected'));
  connection.on('error', (err) => console.error(`[db] error: ${err.message}`));
}

/**
 * Connects to MongoDB, retrying with exponential backoff
 * (2s, 4s, 8s ... capped at maxDelayMs). Throws after the last attempt fails.
 * Once connected, the driver reconnects on its own after short outages.
 */
export async function connectDB(
  uri,
  {
    attempts = 5,
    baseDelayMs = 2000,
    maxDelayMs = 30000,
    serverSelectionTimeoutMS = 5000,
    dnsServers = [],
  } = {},
) {
  if (dnsServers.length > 0) {
    dns.setServers(dnsServers);
    console.log(`[db] using DNS servers ${dnsServers.join(', ')}`);
  }

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS });
      const { host, name } = mongoose.connection;
      console.log(`[db] connected to ${host}/${name}`);
      // Added only after the first success, so failed attempts aren't logged twice.
      addConnectionListeners();
      return mongoose.connection;
    } catch (err) {
      console.error(`[db] attempt ${attempt}/${attempts} failed: ${err.message}`);
      if (attempt === attempts) {
        throw new Error(
          `Could not connect to MongoDB at ${redactUri(uri)} after ${attempts} attempts`,
          { cause: err },
        );
      }
      const delay = Math.min(baseDelayMs * 2 ** (attempt - 1), maxDelayMs);
      console.log(`[db] retrying in ${delay / 1000}s`);
      await sleep(delay);
    }
  }
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    closing = true;
    await mongoose.connection.close();
    console.log('[db] connection closed');
  }
}

const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

/** 'connected' | 'connecting' | 'disconnected' | 'disconnecting' */
export function dbState() {
  return STATES[mongoose.connection.readyState] ?? 'unknown';
}
