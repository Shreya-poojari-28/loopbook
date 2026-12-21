import mongoose from 'mongoose';

import { jsonOptions } from './plugins/toJSON.js';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    // Used in URLs (/designs?category=bags). Stays the same when the name changes.
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 60,
    },
    // Display order: lower first.
    order: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, toJSON: jsonOptions() },
);

// Names are unique ignoring case: "Bags" and "bags" can't both exist.
categorySchema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 }, name: 'name_unique_ci' },
);
categorySchema.index({ order: 1, name: 1 });

export const Category = mongoose.models.Category ?? mongoose.model('Category', categorySchema);
