import { logAdminAction } from '../services/adminLog.service.js';
import { decideReview, listReviews } from '../services/review.service.js';
import { ok } from '../utils/respond.js';

/** GET /api/v1/admin/reviews */
export async function list(req, res) {
  const { items, meta } = await listReviews(req.query);
  ok(res, items, { meta });
}

/** PATCH /api/v1/admin/reviews/:id */
export async function decide(req, res) {
  const result = await decideReview(req.user, req.params.id, req.body);
  await logAdminAction(
    req.user,
    result.review === 'approved' ? 'review.approve' : 'review.reject',
    { kind: 'design', id: result.id, label: result.title },
    result.reviewReason ?? undefined,
  );
  ok(res, result);
}
