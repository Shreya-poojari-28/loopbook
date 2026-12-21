import mongoose from 'mongoose';

/** Named sequences, e.g. "request" → 1001, 1002, ... */
const counterSchema = new mongoose.Schema(
  { _id: { type: String }, value: { type: Number, required: true } },
  { versionKey: false },
);

export const Counter = mongoose.models.Counter ?? mongoose.model('Counter', counterSchema);

/** Atomically returns the next number in a sequence: start, start + 1, ... */
export async function nextNumber(name, start = 1) {
  const doc = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' },
  ).lean();
  return start - 1 + doc.value;
}
