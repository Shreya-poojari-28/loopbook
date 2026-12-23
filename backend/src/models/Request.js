import mongoose from 'mongoose';

import { jsonOptions } from './plugins/toJSON.js';

const { ObjectId } = mongoose.Schema.Types;

export const REQUEST_TYPES = Object.freeze(['design', 'custom']);
export const REQUEST_STATUSES = Object.freeze([
  'sent',
  'accepted',
  'paid',
  'in_progress',
  'shipped',
  'finished',
  'declined',
  'cancelled',
]);
export const ACTORS = Object.freeze(['customer', 'crocheter', 'admin', 'system']);

const sub = (fields) => new mongoose.Schema(fields, { _id: false });
const image = sub({
  url: { type: String, required: true, maxlength: 500 },
  publicId: { type: String, required: true, maxlength: 200 },
});

const requestSchema = new mongoose.Schema(
  {
    // Short number to quote in chats ("Request RQ-1042").
    number: { type: Number, required: true, unique: true },
    // "rq-1042-x7k2m9qa"; the random part keeps /track/:code unguessable.
    trackingCode: { type: String, required: true, unique: true, lowercase: true },
    type: { type: String, enum: REQUEST_TYPES, required: true },

    // The shop the request was sent from decides who gets it.
    crocheter: { type: ObjectId, ref: 'User', required: true },
    design: {
      type: ObjectId,
      ref: 'Design',
      default: null,
      required() {
        return this.type === 'design';
      },
    },
    // The signed-in customer who sent it, for "My requests"; null for guests.
    customerUser: { type: ObjectId, ref: 'User', default: null },
    // How to reach them (guests need no account).
    customer: {
      type: sub({
        name: { type: String, required: true, trim: true, maxlength: 60 },
        whatsapp: { type: String, match: /^\d{8,15}$/ },
        instagram: { type: String, lowercase: true, match: /^[a-z0-9._]{1,30}$/ },
      }),
      required: true,
    },

    // Copied from the offering when sent, so later price changes don't affect it.
    // Custom requests: the price agreed in the chat, entered on accept.
    price: { type: Number, min: 0, max: 1_000_000 },
    deliveryDays: { type: Number, min: 1, max: 365 },
    options: {
      colour: { type: String, trim: true, maxlength: 60 },
      size: { type: String, trim: true, maxlength: 60 },
      notes: { type: String, trim: true, maxlength: 1000 },
    },
    custom: {
      type: sub({
        description: { type: String, trim: true, maxlength: 2000 },
        references: { type: [image], default: [] },
        link: { type: String, trim: true, maxlength: 500 },
        colours: { type: String, trim: true, maxlength: 100 },
        size: { type: String, trim: true, maxlength: 100 },
        budgetMin: { type: Number, min: 0 },
        budgetMax: { type: Number, min: 0 },
        neededBy: { type: Date },
        agreedDate: { type: Date },
        // Set when the reference photos were deleted (60 days after the order closed).
        referencesRemovedAt: { type: Date },
      }),
      default: undefined,
    },

    status: { type: String, enum: REQUEST_STATUSES, default: 'sent' },
    timeline: {
      type: [
        sub({
          status: { type: String, enum: REQUEST_STATUSES, required: true },
          at: { type: Date, default: Date.now },
          by: { type: String, enum: ACTORS, required: true },
          note: { type: String, trim: true, maxlength: 300 },
        }),
      ],
      default: [],
    },
    progress: { completedRows: { type: [String], default: [] } },
    finishedPhoto: { type: image, default: undefined },
  },
  { timestamps: true, toJSON: jsonOptions() },
);

requestSchema.pre('validate', function checkCustomer() {
  if (this.customer && !this.customer.whatsapp && !this.customer.instagram) {
    this.invalidate('customer', 'Give a WhatsApp number or Instagram handle');
  }
});

// Crocheter inbox, filtered by status, newest first.
requestSchema.index({ crocheter: 1, status: 1, createdAt: -1 });
// A customer's own requests, newest first.
requestSchema.index({ customerUser: 1, createdAt: -1 });
// Design delete guard and per-design stats.
requestSchema.index({ design: 1 });

export const Request = mongoose.models.Request ?? mongoose.model('Request', requestSchema);
