import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/index.js';
import { requireAuth, requireRole, validatePagination, RESPONDER_ROLES, ADMIN_ROLES } from '../middleware/index.js';
import { broadcastNewAlert } from '../sockets/index.js';

const router = Router();

const ALERT_TYPES = ['disaster_warning','evacuation_order','weather_threat','road_closure','shelter_capacity',
  'resource_shortage','critical_incident','all_clear','info','custom'];

// GET /api/alerts — list alerts
router.get('/', validatePagination, async (req, res, next) => {
  try {
    const { type, severity, is_active } = req.query;
    const { limit, offset } = req.pagination;
    const conditions = [];
    const params = [];

    if (type) { params.push(type); conditions.push(`type = $${params.length}`); }
    if (severity) { params.push(severity); conditions.push(`severity = $${params.length}`); }
    if (is_active !== undefined) { params.push(is_active === 'true'); conditions.push(`is_active = $${params.length}`); }

    // Exclude expired alerts by default
    conditions.push(`(expires_at IS NULL OR expires_at > now())`);

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT * FROM alerts ${where} ORDER BY
        CASE severity WHEN 'extreme' THEN 0 WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
        created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    const count = await query(`SELECT COUNT(*) FROM alerts ${where}`, params);

    // Add read status if user is authenticated
    if (req.user?.id) {
      const readAlerts = await query(
        'SELECT alert_id FROM alert_reads WHERE user_id = $1 AND alert_id = ANY($2)',
        [req.user.id, rows.map(r => r.id)]
      );
      const readSet = new Set(readAlerts.rows.map(r => r.alert_id));
      rows.forEach(r => { r.is_read = readSet.has(r.id); });
    }

    res.json({ data: rows, total: Number(count.rows[0].count), limit, offset });
  } catch (err) { next(err); }
});

// POST /api/alerts — create alert (admin/responder only)
router.post('/', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { type, severity, title, message, target_area, target_roles, disaster_id,
            latitude, longitude, radius_km, expires_at } = req.body;

    if (!type || !title || !message) return res.status(400).json({ error: 'type, title, and message are required' });
    if (!ALERT_TYPES.includes(type)) return res.status(400).json({ error: `type must be one of: ${ALERT_TYPES.join(', ')}` });

    const { rows } = await query(
      `INSERT INTO alerts (id, disaster_id, type, severity, title, message, target_area, target_roles,
        latitude, longitude, radius_km, expires_at, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [uuid(), disaster_id, type, severity || 'medium', title, message, target_area,
       JSON.stringify(target_roles || []), latitude, longitude, radius_km, expires_at, req.user.id]
    );

    const alert = rows[0];
    const io = req.app.get('io');
    if (io) broadcastNewAlert(io, alert);

    res.status(201).json({ alert });
  } catch (err) { next(err); }
});

// PUT /api/alerts/:id/read — mark as read
router.put('/:id/read', requireAuth, async (req, res, next) => {
  try {
    await query(
      `INSERT INTO alert_reads (alert_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Alert marked as read' });
  } catch (err) { next(err); }
});

// DELETE /api/alerts/:id — deactivate alert
router.delete('/:id', requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const { rows } = await query(
      'UPDATE alerts SET is_active = false, updated_at = now() WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Alert not found' });
    res.json({ message: 'Alert deactivated', id: rows[0].id });
  } catch (err) { next(err); }
});

export default router;
