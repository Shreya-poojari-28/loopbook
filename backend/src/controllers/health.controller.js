import { dbState } from '../config/db.js';
import { ok } from '../utils/respond.js';

/**
 * GET /api/v1/health
 * Used by the host (Render) health check and the frontend "waking up" loader.
 * Stays 200 while the driver reconnects after a short database blip,
 * so the host doesn't restart a healthy process; `db` shows the state.
 */
export function getHealth(req, res) {
  ok(res, {
    status: 'ok',
    db: dbState(),
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
