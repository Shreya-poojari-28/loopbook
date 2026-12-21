import bcrypt from 'bcryptjs';
import { verify as verifyTotp } from 'otplib';

import { TOTP_TOLERANCE_SECONDS } from '../config/auth.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const WRONG_CREDENTIALS = 'Email or password is wrong';
const WRONG_ADMIN_CREDENTIALS = 'Email, password or code is wrong';

/**
 * A real bcrypt hash to compare against when no usable account matches,
 * so a wrong email takes as long as a wrong password and doesn't reveal which accounts exist.
 * Built once at startup (in the background) so the first unknown email isn't slower.
 */
const dummyHash = bcrypt.hash('loopbook-timing-guard', 12);
const getDummyHash = () => dummyHash;

function wrongCredentials() {
  return new ApiError(401, 'INVALID_CREDENTIALS', WRONG_CREDENTIALS);
}

/** Creates a customer or crocheter account. Admins are never created here. */
export async function registerUser({ name, email, password, role }) {
  const user = new User({ name, email, role });
  await user.setPassword(password);

  try {
    await user.save();
  } catch (err) {
    if (err?.code === 11000) {
      throw ApiError.conflict('An account with this email already exists', {
        email: 'is already registered',
      });
    }
    throw err;
  }
  return user;
}

/**
 * Checks email + password for the normal sign-in.
 * Admins must use the hidden 2FA login, so they get the same generic error here.
 */
export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || user.role === 'admin') {
    await bcrypt.compare(password, await getDummyHash());
    throw wrongCredentials();
  }

  const matches = await user.checkPassword(password);
  if (!matches) throw wrongCredentials();

  return user;
}

/**
 * Accepts a 6-digit code once: returns false for a wrong code, or for one at or before
 * the last accepted time step (replay). Claims the step atomically, so two requests
 * racing with the same code can't both win.
 */
async function useTotpCode(user, code) {
  let result;
  try {
    result = await verifyTotp({
      secret: user.totpSecret,
      token: code,
      epochTolerance: TOTP_TOLERANCE_SECONDS,
      ...(typeof user.totpLastStep === 'number' ? { afterTimeStep: user.totpLastStep } : {}),
    });
  } catch {
    return false;
  }
  if (!result?.valid) return false;

  const claimed = await User.updateOne(
    {
      _id: user._id,
      $or: [{ totpLastStep: { $exists: false } }, { totpLastStep: { $lt: result.timeStep } }],
    },
    { $set: { totpLastStep: result.timeStep } },
  );
  return claimed.modifiedCount === 1;
}

/**
 * Hidden admin sign-in: password and authenticator code must both be right.
 * Every failure (unknown email, not an admin, no 2FA set up, wrong password,
 * wrong or reused code) gets the same message.
 */
export async function loginAdmin({ email, password, code }) {
  const fail = () => new ApiError(401, 'INVALID_CREDENTIALS', WRONG_ADMIN_CREDENTIALS);
  const user = await User.findOne({ email }).select('+passwordHash +totpSecret +totpLastStep');

  if (!user || user.role !== 'admin' || !user.totpSecret) {
    await bcrypt.compare(password, await getDummyHash());
    throw fail();
  }

  if (!(await user.checkPassword(password))) throw fail();
  if (!(await useTotpCode(user, code))) throw fail();

  return user;
}
