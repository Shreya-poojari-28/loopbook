import { CrocheterProfile } from '../models/CrocheterProfile.js';
import { Design } from '../models/Design.js';
import { Request } from '../models/Request.js';
import { User } from '../models/User.js';

/** Weeks run Monday to Sunday, India time. */
const TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET_MS = 330 * 60_000;
const DAY_MS = 86_400_000;

/** The instant Monday 00:00 IST began, `weeksAgo` weeks before this week. */
function weekStart(weeksAgo = 0, now = Date.now()) {
  const ist = new Date(now + IST_OFFSET_MS);
  const midnight = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  const monday = midnight - ((ist.getUTCDay() + 6) % 7) * DAY_MS;
  return new Date(monday - weeksAgo * 7 * DAY_MS - IST_OFFSET_MS);
}

const countBy = (rows) => Object.fromEntries(rows.map((r) => [r._id ?? 'none', r.n]));

const topCard = (d) => ({
  id: String(d._id),
  title: d.title,
  slug: d.slug,
  views: d.stats?.views ?? 0,
  requests: d.stats?.requests ?? 0,
  favourites: d.stats?.favourites ?? 0,
  original: d.owner ? { id: String(d.owner._id), name: d.owner.name } : null,
});

/** GET /admin/stats: dashboard counts, top designs and requests per week. */
export async function getStats({ weeks }) {
  const since = weekStart(weeks - 1);
  const thisWeek = weekStart(0);
  const top = (field) =>
    Design.find({ status: 'published' })
      .select('title slug stats owner')
      .sort({ [`stats.${field}`]: -1, _id: 1 })
      .limit(5)
      .populate('owner', 'name')
      .lean();

  const [
    users,
    designs,
    pendingReviews,
    shops,
    accepting,
    requests,
    newRequests,
    perWeek,
    byViews,
    byRequests,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]),
    Design.aggregate([
      {
        $group: {
          _id: {
            kind: { $cond: [{ $ifNull: ['$owner', false] }, 'originals', 'library'] },
            status: '$status',
          },
          n: { $sum: 1 },
        },
      },
    ]),
    Design.countDocuments({ owner: { $ne: null }, review: 'pending', status: { $ne: 'hidden' } }),
    CrocheterProfile.countDocuments(),
    CrocheterProfile.countDocuments({ 'custom.accepting': true }),
    Request.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Request.countDocuments({ createdAt: { $gte: thisWeek } }),
    Request.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: '$createdAt',
              unit: 'week',
              startOfWeek: 'monday',
              timezone: TIMEZONE,
            },
          },
          requests: { $sum: 1 },
          custom: { $sum: { $cond: [{ $eq: ['$type', 'custom'] }, 1, 0] } },
        },
      },
    ]),
    top('views'),
    top('requests'),
  ]);

  const designCounts = { library: {}, originals: {} };
  for (const row of designs) designCounts[row._id.kind][row._id.status] = row.n;
  const fill = (counts) => ({
    published: counts.published ?? 0,
    draft: counts.draft ?? 0,
    hidden: counts.hidden ?? 0,
  });

  const byWeek = new Map(perWeek.map((w) => [w._id.getTime(), w]));
  const requestStatus = countBy(requests);

  return {
    users: {
      total: users.reduce((n, r) => n + r.n, 0),
      customer: countBy(users).customer ?? 0,
      crocheter: countBy(users).crocheter ?? 0,
      admin: countBy(users).admin ?? 0,
    },
    designs: {
      library: fill(designCounts.library),
      originals: fill(designCounts.originals),
      pendingReviews,
    },
    shops: { total: shops, acceptingCustom: accepting },
    requests: {
      total: requests.reduce((n, r) => n + r.n, 0),
      thisWeek: newRequests,
      byStatus: Object.fromEntries(
        [
          'sent',
          'accepted',
          'paid',
          'in_progress',
          'shipped',
          'finished',
          'declined',
          'cancelled',
        ].map((s) => [s, requestStatus[s] ?? 0]),
      ),
    },
    topDesigns: { byViews: byViews.map(topCard), byRequests: byRequests.map(topCard) },
    // Oldest first, every week present (zero when quiet). weekStart is the Monday, India time.
    requestsPerWeek: Array.from({ length: weeks }, (_, i) => {
      const start = weekStart(weeks - 1 - i);
      const row = byWeek.get(start.getTime());
      return {
        weekStart: new Date(start.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10),
        requests: row?.requests ?? 0,
        custom: row?.custom ?? 0,
      };
    }),
    timezone: TIMEZONE,
  };
}
