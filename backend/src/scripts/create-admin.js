/**
 * Creates an admin account with authenticator (2FA) sign-in. Admins can't sign up through the API.
 *
 *   npm run create-admin                  new admin
 *   npm run create-admin -- --reset-2fa   existing admin lost their phone: new QR code,
 *                                         optional new password, signed out everywhere
 *
 * The admin is saved only after a correct code from the authenticator app,
 * which proves the QR code was scanned correctly.
 */
import readline from 'node:readline';

import { generateSecret, generateURI, verify } from 'otplib';
import QRCode from 'qrcode';
import { z } from 'zod';

import { TOTP_TOLERANCE_SECONDS } from '../config/auth.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { loadEnv } from '../config/env.js';
import { RefreshSession } from '../models/RefreshSession.js';
import { User } from '../models/User.js';
import { emailField } from '../validators/auth.validators.js';

const ISSUER = 'Loopbook';
const CODE_ATTEMPTS = 3;

const nameField = z.string().trim().min(1, 'Name is required').max(60, 'Use at most 60 characters');
// Stricter than customer accounts: admins can change everything.
const adminPassword = z
  .string()
  .min(12, 'Use at least 12 characters for an admin')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Use at most 72 characters');

// ---------- prompts (work in a terminal and with piped input) ----------

const interactive = Boolean(process.stdin.isTTY);
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: interactive,
});
let muted = false;
// Hide typed characters while asking for a password (readline has no public option for this).
const writeToOutput = rl._writeToOutput.bind(rl);
rl._writeToOutput = (text) => {
  if (!muted) writeToOutput(text);
};
const lines = rl[Symbol.asyncIterator]();

async function ask(question, { hidden = false } = {}) {
  process.stdout.write(question);
  muted = hidden && interactive;
  const { value, done } = await lines.next();
  muted = false;
  if (hidden && interactive) process.stdout.write('\n');
  if (done) throw new Error('Input ended before all questions were answered');
  return value;
}

/** Asks until the answer passes the Zod schema. */
async function askValid(question, schema, options) {
  for (;;) {
    const result = schema.safeParse(await ask(question, options));
    if (result.success) return result.data;
    console.log(`  ${result.error.issues[0].message}`);
    if (!interactive) throw new Error('Invalid input');
  }
}

async function askNewPassword({ optional = false } = {}) {
  for (;;) {
    const first = await ask(
      optional
        ? 'New password (hidden as you type; just Enter keeps the current one): '
        : 'Password (hidden as you type, then press Enter): ',
      { hidden: true },
    );
    if (optional && first === '') return null;

    const checked = adminPassword.safeParse(first);
    if (!checked.success) {
      console.log(`  ${checked.error.issues[0].message}`);
      if (!interactive) throw new Error('Invalid input');
      continue;
    }
    if ((await ask('Type it again (hidden): ', { hidden: true })) === first) return first;
    console.log("  The passwords don't match.");
    if (!interactive) throw new Error('Invalid input');
  }
}

// ---------- 2FA setup ----------

async function showQrCode(email, secret) {
  const uri = generateURI({ issuer: ISSUER, label: email, secret });
  console.log(
    '\nScan this with an authenticator app (Google Authenticator, Authy, 1Password...):\n',
  );
  console.log(await QRCode.toString(uri, { type: 'terminal', small: true }));
  console.log(`Can't scan? Add it by hand. Account: ${email}  Key: ${secret}\n`);
}

/** Returns the time step of the accepted code, or null after too many wrong codes. */
async function confirmCode(secret) {
  for (let attempt = 1; attempt <= CODE_ATTEMPTS; attempt += 1) {
    const code = (await ask('Enter the 6-digit code the app shows: ')).trim();
    const result = /^\d{6}$/.test(code)
      ? await verify({ secret, token: code, epochTolerance: TOTP_TOLERANCE_SECONDS })
      : { valid: false };
    if (result.valid) return result.timeStep;
    console.log(
      `  That code didn't match (${attempt}/${CODE_ATTEMPTS}). Check the phone's clock is right.`,
    );
  }
  return null;
}

// ---------- flows ----------

async function createAdmin() {
  console.log('Create a Loopbook admin\n');
  const name = await askValid('Name: ', nameField);
  const email = await askValid('Email: ', emailField);

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new Error(
      existing.role === 'admin'
        ? 'That email is already an admin. Use --reset-2fa to set up a new authenticator.'
        : `That email belongs to a ${existing.role} account. Use a different email for the admin.`,
    );
  }

  const password = await askNewPassword();
  const secret = generateSecret();
  await showQrCode(email, secret);

  const step = await confirmCode(secret);
  if (step === null) throw new Error('Too many wrong codes. Nothing was saved; run it again.');

  const admin = new User({ name, email, role: 'admin', totpSecret: secret, totpLastStep: step });
  await admin.setPassword(password);
  await admin.save();
  console.log(`\nAdmin ${email} created. Sign in at /admin/login with your password and a code.`);
}

async function resetTwoFactor() {
  console.log("Reset an admin's authenticator\n");
  const email = await askValid('Admin email: ', emailField);
  const admin = await User.findOne({ email, role: 'admin' });
  if (!admin) throw new Error('No admin with that email.');

  const password = await askNewPassword({ optional: true });
  const secret = generateSecret();
  await showQrCode(email, secret);

  const step = await confirmCode(secret);
  if (step === null) throw new Error('Too many wrong codes. Nothing was changed; run it again.');

  admin.totpSecret = secret;
  admin.totpLastStep = step;
  if (password) await admin.setPassword(password);
  await admin.save();
  const { deletedCount } = await RefreshSession.deleteMany({ user: admin._id });
  console.log(
    `\nNew authenticator saved for ${email}${password ? ', password changed' : ''}. ` +
      `Signed out of ${deletedCount} session(s); the old app entry no longer works.`,
  );
}

// ---------- main ----------

async function main() {
  const reset = process.argv.includes('--reset-2fa');
  const env = loadEnv();
  // Quiet the [db] logs from the server's connection code.
  const log = console.log;
  console.log = (...args) => (String(args[0]).startsWith('[db]') ? undefined : log(...args));
  await connectDB(env.MONGODB_URI, { dnsServers: env.DNS_SERVERS, attempts: 2 });
  console.log = log;

  try {
    await (reset ? resetTwoFactor() : createAdmin());
    return 0;
  } catch (err) {
    console.error(`\n${err.message}`);
    return 1;
  } finally {
    rl.close();
    console.log = (...args) => (String(args[0]).startsWith('[db]') ? undefined : log(...args));
    await disconnectDB().catch(() => {});
    console.log = log;
  }
}

process.exitCode = await main();
