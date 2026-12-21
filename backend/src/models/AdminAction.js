import mongoose from 'mongoose';

export const ADMIN_ACTIONS = [
  'design.create',
  'design.update',
  'design.delete',
  'design.hide',
  'design.unhide',
  'review.approve',
  'review.reject',
  'user.role',
  'category.create',
  'category.update',
  'category.delete',
];

/** Who did what, for the admin log. Written after the action succeeds; never edited. */
const adminActionSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: ADMIN_ACTIONS, required: true },
    target: {
      kind: { type: String, enum: ['design', 'user', 'category'], required: true },
      id: { type: mongoose.Schema.Types.ObjectId, required: true },
      // A readable name at the time (title, email, category name); survives deletes.
      label: { type: String, maxlength: 200 },
    },
    note: { type: String, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

adminActionSchema.index({ createdAt: -1 });
adminActionSchema.index({ 'target.id': 1, createdAt: -1 });

export const AdminAction =
  mongoose.models.AdminAction ?? mongoose.model('AdminAction', adminActionSchema);
