import mongoose from 'mongoose';

/**
 * One signed-in browser. The refresh token cookie carries this session's `jti`.
 * Each refresh replaces the session with a new one (rotation); the old one is kept
 * with `rotatedAt` set so reuse can be spotted. MongoDB deletes expired sessions itself.
 */
const refreshSessionSchema = new mongoose.Schema(
  {
    jti: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    remember: { type: Boolean, default: false },
    // true for admin sessions: refreshing never pushes expiresAt later.
    fixedExpiry: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
    rotatedAt: { type: Date },
    userAgent: { type: String, maxlength: 300 },
  },
  { timestamps: true },
);

// TTL index: MongoDB removes the document once expiresAt has passed.
refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshSession =
  mongoose.models.RefreshSession ?? mongoose.model('RefreshSession', refreshSessionSchema);
