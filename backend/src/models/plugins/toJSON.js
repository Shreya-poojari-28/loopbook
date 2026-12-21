/**
 * Shared JSON output for models: `_id` becomes `id`, `__v` is dropped,
 * and any listed private fields are removed.
 */
export function jsonOptions(hiddenFields = []) {
  return {
    versionKey: false,
    transform(doc, ret) {
      ret.id = ret._id.toString();
      delete ret._id;
      for (const field of hiddenFields) delete ret[field];
      return ret;
    },
  };
}
