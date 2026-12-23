import mongoose from 'mongoose';

import { jsonOptions } from './plugins/toJSON.js';

const { ObjectId } = mongoose.Schema.Types;

/** 3–30 characters: lowercase letters, numbers and single hyphens, e.g. "priya-crochets". */
export const HANDLE_PATTERN = /^(?=.{3,30}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Handles that would clash with routes or look official. */
export const RESERVED_HANDLES = Object.freeze(
  new Set([
    'me',
    'admin',
    'administrator',
    'api',
    'app',
    'auth',
    'c',
    'custom',
    'designs',
    'help',
    'login',
    'logout',
    'loopbook',
    'new',
    'register',
    'settings',
    'shop',
    'shops',
    'signup',
    'staff',
    'support',
    'track',
    'www',
  ]),
);

export const MAX_OFFERINGS = 200;

const offeringSchema = new mongoose.Schema(
  {
    design: { type: ObjectId, ref: 'Design', required: true },
    price: { type: Number, required: true, min: 0, max: 1_000_000 }, // whole rupees
    deliveryDays: { type: Number, required: true, min: 1, max: 365 },
    active: { type: Boolean, default: true },
  },
  { _id: false },
);

const crocheterProfileSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true, unique: true },
    handle: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: [HANDLE_PATTERN, 'Use 3–30 lowercase letters, numbers and single hyphens'],
      validate: {
        validator: (handle) => !RESERVED_HANDLES.has(handle),
        message: 'This handle is reserved',
      },
    },
    displayName: { type: String, required: true, trim: true, maxlength: 60 },
    bio: { type: String, trim: true, maxlength: 500 },
    // Off: only people with the shop link find this shop.
    listed: { type: Boolean, default: true },
    city: { type: String, trim: true, maxlength: 60 },
    // Digits with country code, no "+", ready for wa.me/<number>. Private until a request is sent.
    whatsapp: { type: String, match: [/^\d{8,15}$/, 'Not a phone number'] },
    // Without the "@".
    instagram: {
      type: String,
      lowercase: true,
      match: [/^[a-z0-9._]{1,30}$/, 'Not an Instagram handle'],
    },
    // e.g. "UPI: priya@okaxis". Shown to a customer only after they send a request.
    paymentNote: { type: String, trim: true, maxlength: 300 },
    custom: {
      accepting: { type: Boolean, default: false },
      startingPrice: { type: Number, min: 0, max: 1_000_000 },
      note: { type: String, trim: true, maxlength: 300 },
    },
    offerings: {
      type: [offeringSchema],
      default: [],
      validate: {
        validator: (list) => list.length <= MAX_OFFERINGS,
        message: `At most ${MAX_OFFERINGS} designs`,
      },
    },
  },
  { timestamps: true, toJSON: jsonOptions() },
);

// Public shop pages list a design's offerers; the design delete guard counts them.
crocheterProfileSchema.index({ 'offerings.design': 1 });

export const CrocheterProfile =
  mongoose.models.CrocheterProfile ?? mongoose.model('CrocheterProfile', crocheterProfileSchema);
