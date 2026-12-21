import { z } from 'zod';

const emptyToUndefined = (value) => (value === '' ? undefined : value);

export const reviewListQuery = z.object({
  review: z.preprocess(
    emptyToUndefined,
    z
      .enum(['pending', 'approved', 'rejected'], { error: 'Use pending, approved or rejected' })
      .default('pending'),
  ),
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1000).default(1)),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(50).default(20)),
});

export const reviewDecisionSchema = z
  .object({
    decision: z.enum(['approve', 'reject'], { error: 'Choose approve or reject' }),
    reason: z
      .string()
      .trim()
      .max(500, 'Reason can be at most 500 characters')
      .optional()
      .transform((value) => value || undefined),
  })
  .refine((b) => b.decision === 'approve' || (b.reason && b.reason.length >= 10), {
    message: 'Tell the maker why (at least 10 characters)',
    path: ['reason'],
  });
