import { Router } from 'express';
import { query } from '../config/index.js';
import { requireAuth, requireRole, validatePagination, ADMIN_ROLES, RESPONDER_ROLES } from '../middleware/index.js';
import { broadcastDisasterStatusUpdate } from '../sockets/index.js';

const router = Router();

// GET /api/disasters — list active/historical disasters
router.get('/', validatePagination, async (req, res, next) => {
  try {
    const { status, type } = req.query;
    const { limit, offset } = req.pagination;
    const conditions = [];
    const params = [];

    if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
    if (type) { params.push(type); conditions.push(`type = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT * FROM disasters ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    const count = await query(`SELECT COUNT(*) FROM disasters ${where}`, params);

    res.json({ data: rows, total: Number(count.rows[0].count), limit, offset });
  } catch (err) { next(err); }
});

// POST /api/disasters — create new disaster (admin only)
router.post('/', requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const { name, type, severity, description, center_latitude, center_longitude, affected_area, district, state, affected_people } = req.body;
    if (!name || !type) return res.status(400).json({ error: 'name and type are required' });

    const { rows } = await query(
      `INSERT INTO disasters (name, type, severity, description, center_latitude, center_longitude, affected_area, district, state, affected_people, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [name, type, severity || 'medium', description, center_latitude, center_longitude,
       affected_area ? JSON.stringify(affected_area) : null, district, state, affected_people || 0, req.user.id]
    );
    res.status(201).json({ disaster: rows[0] });
  } catch (err) { next(err); }
});

// GET /api/disasters/:id — disaster detail
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM disasters WHERE id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Disaster not found' });
    res.json({ disaster: rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/disasters/:id — update disaster
router.put('/:id', requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const { name, severity, status, description, affected_people, casualties, end_date } = req.body;
    const { rows } = await query(
      `UPDATE disasters SET
        name = COALESCE($1, name), severity = COALESCE($2, severity), status = COALESCE($3, status),
        description = COALESCE($4, description), affected_people = COALESCE($5, affected_people),
        casualties = COALESCE($6, casualties), end_date = COALESCE($7, end_date), updated_at = now()
       WHERE id = $8 RETURNING *`,
      [name, severity, status, description, affected_people, casualties, end_date, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Disaster not found' });

    // Broadcast update via WebSocket
    const io = req.app.get('io');
    if (io) broadcastDisasterStatusUpdate(io, rows[0]);

    res.json({ disaster: rows[0] });
  } catch (err) { next(err); }
});

// GET /api/disasters/:id/statistics — disaster statistics
router.get('/:id/statistics', async (req, res, next) => {
  try {
    const disasterId = req.params.id;
    const [incidents, requests, resources, teams, shelters] = await Promise.all([
      query(`SELECT severity, status, COUNT(*) FROM incidents WHERE disaster_id = $1 AND NOT is_deleted GROUP BY severity, status`, [disasterId]),
      query(`SELECT priority, status, COUNT(*) FROM emergency_requests WHERE disaster_id = $1 GROUP BY priority, status`, [disasterId]),
      query(`SELECT category, SUM(quantity) as total, SUM(available) as avail, SUM(allocated) as alloc FROM resources GROUP BY category`),
      query(`SELECT status, COUNT(*) FROM rescue_teams GROUP BY status`),
      query(`SELECT SUM(capacity) as total_capacity, SUM(current_occupancy) as total_occupancy FROM shelters WHERE status = 'active'`),
    ]);

    const totalIncidents = incidents.rows.reduce((s, r) => s + Number(r.count), 0);
    const criticalIncidents = incidents.rows.filter(r => ['critical', 'extreme'].includes(r.severity)).reduce((s, r) => s + Number(r.count), 0);
    const openRequests = requests.rows.filter(r => ['open', 'assigned', 'in_progress'].includes(r.status)).reduce((s, r) => s + Number(r.count), 0);

    res.json({
      incidents: { total: totalIncidents, critical: criticalIncidents, byStatus: groupBy(incidents.rows), bySeverity: groupBy(incidents.rows, 'severity') },
      requests: { total: requests.rows.reduce((s, r) => s + Number(r.count), 0), open: openRequests, byPriority: groupBy(requests.rows, 'priority') },
      resources: { byCategory: resources.rows },
      teams: { byStatus: Object.fromEntries(teams.rows.map(r => [r.status, Number(r.count)])) },
      shelters: { totalCapacity: Number(shelters.rows[0]?.total_capacity || 0), totalOccupancy: Number(shelters.rows[0]?.total_occupancy || 0) },
    });
  } catch (err) { next(err); }
});

function groupBy(rows, key = 'status') {
  return Object.fromEntries(rows.map(r => [r[key], Number(r.count)]));
}

export default router;
