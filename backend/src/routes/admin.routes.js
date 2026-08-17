import { Router } from 'express';
import { query } from '../config/index.js';

const router = Router();

router.get('/dashboard', async (req, res, next) => {
  try {
    const [byStatus, bySeverity, byType, avgVerifyTime] = await Promise.all([
      query(`SELECT status, COUNT(*) FROM sos_reports GROUP BY status`),
      query(
        `SELECT vr.severity, COUNT(*) FROM sos_reports s
         JOIN LATERAL (
           SELECT severity FROM verification_results WHERE sos_id = s.id ORDER BY verified_at DESC LIMIT 1
         ) vr ON true
         GROUP BY vr.severity`
      ),
      query(`SELECT disaster_type, COUNT(*) FROM sos_reports GROUP BY disaster_type`),
      query(
        `SELECT AVG(EXTRACT(EPOCH FROM (vr.verified_at - s.created_at))) AS avg_seconds
         FROM sos_reports s
         JOIN LATERAL (
           SELECT verified_at FROM verification_results WHERE sos_id = s.id ORDER BY verified_at DESC LIMIT 1
         ) vr ON true`
      ),
    ]);

    res.json({
      byStatus: Object.fromEntries(byStatus.rows.map((r) => [r.status, Number(r.count)])),
      bySeverity: Object.fromEntries(bySeverity.rows.map((r) => [r.severity, Number(r.count)])),
      byDisasterType: Object.fromEntries(byType.rows.map((r) => [r.disaster_type, Number(r.count)])),
      avgVerificationSeconds: Math.round(avgVerifyTime.rows[0]?.avg_seconds || 0),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/heatmap', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT s.latitude, s.longitude, s.disaster_type, vr.severity
       FROM sos_reports s
       LEFT JOIN LATERAL (
         SELECT severity FROM verification_results WHERE sos_id = s.id ORDER BY verified_at DESC LIMIT 1
       ) vr ON true
       WHERE s.status IN ('pending','verifying','verified_genuine')
       ORDER BY s.created_at DESC LIMIT 500`
    );
    res.json({ points: rows });
  } catch (err) {
    next(err);
  }
});

// Display-time grouping of nearby active reports for the ops map. This does
// NOT alter any individual report's status — see docs/ai-verification-engine.md
// "Duplicate & Multi-User Incident Clustering" for why.
router.get('/clusters', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, disaster_type, latitude, longitude, created_at
       FROM sos_reports
       WHERE status IN ('pending','verifying','verified_genuine')
         AND created_at > now() - interval '2 hours'`
    );

    const clusters = [];
    const used = new Set();
    for (let i = 0; i < rows.length; i++) {
      if (used.has(rows[i].id)) continue;
      const group = [rows[i]];
      used.add(rows[i].id);
      for (let j = i + 1; j < rows.length; j++) {
        if (used.has(rows[j].id) || rows[j].disaster_type !== rows[i].disaster_type) continue;
        const dKm = haversine(rows[i].latitude, rows[i].longitude, rows[j].latitude, rows[j].longitude);
        const minutesApart = Math.abs(new Date(rows[i].created_at) - new Date(rows[j].created_at)) / 60000;
        if (dKm <= 1 && minutesApart <= 60) {
          group.push(rows[j]);
          used.add(rows[j].id);
        }
      }
      clusters.push({
        disasterType: rows[i].disaster_type,
        reportCount: group.length,
        centroid: {
          latitude: group.reduce((s, r) => s + r.latitude, 0) / group.length,
          longitude: group.reduce((s, r) => s + r.longitude, 0) / group.length,
        },
        sosIds: group.map((r) => r.id),
      });
    }
    res.json({ clusters });
  } catch (err) {
    next(err);
  }
});

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default router;
