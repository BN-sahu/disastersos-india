import { Router } from 'express';
import { query } from '../config/index.js';
import { requireRole, ADMIN_ROLES, RESPONDER_ROLES } from '../middleware/index.js';

const router = Router();

// GET /api/reports/incident-summary — incident statistics
router.get('/incident-summary', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { disaster_id, days = 7 } = req.query;
    const conditions = ['NOT is_deleted'];
    const params = [];

    if (disaster_id) { params.push(disaster_id); conditions.push(`disaster_id = $${params.length}`); }
    params.push(Number(days));
    conditions.push(`created_at > now() - ($${params.length} || ' days')::interval`);

    const where = `WHERE ${conditions.join(' AND ')}`;

    const [byType, bySeverity, byStatus, timeline] = await Promise.all([
      query(`SELECT type, COUNT(*) FROM incidents ${where} GROUP BY type ORDER BY count DESC`, params),
      query(`SELECT severity, COUNT(*) FROM incidents ${where} GROUP BY severity`, params),
      query(`SELECT status, COUNT(*) FROM incidents ${where} GROUP BY status`, params),
      query(`SELECT DATE(created_at) as date, COUNT(*) FROM incidents ${where} GROUP BY DATE(created_at) ORDER BY date`, params),
    ]);

    res.json({
      byType: byType.rows,
      bySeverity: bySeverity.rows,
      byStatus: byStatus.rows,
      timeline: timeline.rows,
      period: `Last ${days} days`,
    });
  } catch (err) { next(err); }
});

// GET /api/reports/resource-utilization
router.get('/resource-utilization', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const [byCategory, shortages, allocations] = await Promise.all([
      query(`SELECT category, SUM(quantity) as total, SUM(available) as available, SUM(allocated) as allocated,
             ROUND(SUM(allocated)::numeric / GREATEST(SUM(quantity), 1) * 100, 1) as utilization_pct
             FROM resources GROUP BY category ORDER BY utilization_pct DESC`),
      query(`SELECT * FROM resources WHERE status IN ('critical', 'depleted') ORDER BY category`),
      query(`SELECT ra.*, r.name as resource_name, r.category
             FROM resource_allocations ra JOIN resources r ON ra.resource_id = r.id
             ORDER BY ra.allocated_at DESC LIMIT 20`),
    ]);

    res.json({
      byCategory: byCategory.rows,
      shortages: shortages.rows,
      recentAllocations: allocations.rows,
    });
  } catch (err) { next(err); }
});

// GET /api/reports/team-performance
router.get('/team-performance', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const [statusSummary, teams] = await Promise.all([
      query(`SELECT status, COUNT(*) FROM rescue_teams GROUP BY status`),
      query(`SELECT id, name, team_type, status, member_count, current_mission, specialization FROM rescue_teams ORDER BY name`),
    ]);

    res.json({
      statusSummary: Object.fromEntries(statusSummary.rows.map(r => [r.status, Number(r.count)])),
      teams: teams.rows,
      totalMembers: teams.rows.reduce((s, t) => s + (t.member_count || 0), 0),
    });
  } catch (err) { next(err); }
});

// GET /api/reports/timeline — incident timeline
router.get('/timeline', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { disaster_id, hours = 24 } = req.query;
    const conditions = ['NOT is_deleted'];
    const params = [];

    if (disaster_id) { params.push(disaster_id); conditions.push(`disaster_id = $${params.length}`); }
    params.push(Number(hours));
    conditions.push(`created_at > now() - ($${params.length} || ' hours')::interval`);

    const where = `WHERE ${conditions.join(' AND ')}`;

    const { rows } = await query(
      `SELECT id, title, type, severity, status, address, created_at, updated_at, affected_count
       FROM incidents ${where} ORDER BY created_at DESC LIMIT 100`,
      params
    );

    // Also get recent audit logs
    const auditLogs = await query(
      `SELECT * FROM audit_logs WHERE created_at > now() - ($1 || ' hours')::interval ORDER BY created_at DESC LIMIT 50`,
      [Number(hours)]
    );

    res.json({
      incidents: rows,
      auditTrail: auditLogs.rows,
      period: `Last ${hours} hours`,
    });
  } catch (err) { next(err); }
});

export default router;
