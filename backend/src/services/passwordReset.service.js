import { createHash, randomBytes } from 'node:crypto';

import { RESET_LINKS_PER_ACCOUNT, RESET_TOKEN_TTL_MS } from '../config/auth.js';
import { getEnv } from '../config/env.js';
import { PasswordReset } from '../models/PasswordReset.js';
import { RefreshSession } from '../models/RefreshSession.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { canSendEmail, sendEmail } from './email.service.js';

const hash = (token) => createHash('sha256').update(token).digest('hex');

/** The token is after the #, so browsers never send it to a server or in a Referer header. */
const resetLink = (token) => `${getEnv().CLIENT_URL[0]}/reset-password#token=${token}`;

function resetEmail(link) {
  const minutes = RESET_TOKEN_TTL_MS / 60_000;
  const ignore = 'If you didn’t ask for this, ignore this email. Your password stays the same.';
  return {
    subject: 'Reset your Loopbook password',
    text: `Choose a new password for your Loopbook account:\n\n${link}\n\nThe link works once, for ${minutes} minutes.\n\n${ignore}`,
    html: `<div style="font-family:sans-serif;font-size:16px;line-height:1.5;color:#222">
<p>Choose a new password for your Loopbook account:</p>
<p><a href="${link}">Choose a new password</a></p>
<p>The link works once, for ${minutes} minutes.</p>
<p>${ignore}</p>
</div>`,
  };
}

/** Throws 503 when no email can be sent. Says nothing about any account. */
export function assertResetAvailable() {
  if (!canSendEmail() && getEnv().NODE_ENV !== 'development') {
    throw new ApiError(
      503,
      'EMAIL_UNAVAILABLE',
      'Resetting a password by email isn’t available right now. Please try again later.',
    );
  }
}

/**
 * Emails a reset link if the account exists. Does nothing for an unknown email, for an admin
 * (their password and 2FA are reset with `npm run create-admin`), or when the account already
 * has several working links, so nobody's inbox can be flooded.
 * Slower when there is an account: don't make the client wait for it.
 */
export async function sendResetLink(email) {
  const user = await User.findOne({ email }).select('email role').lean();
  if (!user || user.role === 'admin') return;

  const now = Date.now();
  const active = await PasswordReset.countDocuments({
    user: user._id,
    expiresAt: { $gt: new Date(now) },
  });
  if (active >= RESET_LINKS_PER_ACCOUNT) return;

  const token = randomBytes(32).toString('base64url');
  const reset = await PasswordReset.create({
    user: user._id,
    tokenHash: hash(token),
    expiresAt: new Date(now + RESET_TOKEN_TTL_MS),
  });

  const link = resetLink(token);
  if (!canSendEmail()) {
    // Development only (see assertResetAvailable).
    console.log(`[email] not set up; password reset link: ${link}`);
    return;
  }
  try {
    await sendEmail({ to: user.email, ...resetEmail(link) });
  } catch (err) {
    // Never arrived, so it shouldn't count towards the limit.
    await PasswordReset.deleteOne({ _id: reset._id });
    throw err;
  }
}

/**
 * Sets a new password with the token from the email, then ends every session of that user
 * and cancels their other links. The token is deleted first, in one step, so it works once
 * even if two requests race.
 */
export async function resetPassword({ token, password }) {
  const invalid = () =>
    new ApiError(
      400,
      'RESET_LINK_INVALID',
      'This link has expired or was already used. Ask for a new one.',
    );

  const reset = await PasswordReset.findOneAndDelete({
    tokenHash: hash(token),
    // MongoDB's own clean-up can be a minute late.
    expiresAt: { $gt: new Date() },
  });
  if (!reset) throw invalid();

  const user = await User.findById(reset.user);
  if (!user || user.role === 'admin') throw invalid();

  await user.setPassword(password);
  user.passwordChangedAt = new Date();
  await user.save();
  await Promise.all([
    RefreshSession.deleteMany({ user: user._id }),
    PasswordReset.deleteMany({ user: user._id }),
  ]);
}
