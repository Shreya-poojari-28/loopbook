import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import { jsonOptions } from './plugins/toJSON.js';

export const ROLES = Object.freeze(['customer', 'crocheter', 'admin']);
/** Roles anyone can pick when signing up. Admins are made with `npm run create-admin`. */
export const SIGNUP_ROLES = Object.freeze(['customer', 'crocheter']);

const BCRYPT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 254,
    },
    // Never returned by queries unless asked for with .select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    // Set by a password reset. Access tokens from before it stop working.
    passwordChangedAt: { type: Date },
    // Admin 2FA (authenticator app). Set by `npm run create-admin`. Never returned by queries.
    totpSecret: { type: String, select: false },
    // Time step of the last code accepted, so a code can't be used twice.
    totpLastStep: { type: Number, select: false },
    role: { type: String, enum: ROLES, default: 'customer', index: true },
    avatar: {
      url: { type: String },
      publicId: { type: String },
    },
    favourites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Design' }],
  },
  {
    timestamps: true,
    toJSON: jsonOptions(['passwordHash', 'passwordChangedAt', 'totpSecret', 'totpLastStep']),
  },
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
};

/** Needs passwordHash loaded: User.findOne(...).select('+passwordHash'). */
userSchema.methods.checkPassword = function checkPassword(password) {
  if (!this.passwordHash)
    throw new Error('checkPassword needs passwordHash; use .select("+passwordHash")');
  return bcrypt.compare(password, this.passwordHash);
};

export const User = mongoose.models.User ?? mongoose.model('User', userSchema);
