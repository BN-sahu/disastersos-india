import { Router } from 'express';
import { query } from '../config/index.js';
import { requireAuth, requireRole, validatePagination, RESPONDER_ROLES, ADMIN_ROLES } from '../middleware/index.js';
import { broadcastTeamStatusChange } from '../sockets/index.js';

const router = Router();

const TEAM_STATUSES = ['available','dispatched','on_mission','returning','busy','offline','standby'];

// GET /api/teams — list with status
router.get('/', validatePagination, async (req, res, next) => {
  try {
    const { status, team_type, district } = req.query;
    const { limit, offset } = req.pagination;
    const conditions = [];
    const params = [];

    if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
    if (team_type) { params.push(team_type); conditions.push(`team_type = $${params.length}`); }
    if (district) { params.push(district); conditions.push(`district = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT * FROM rescue_teams ${where} ORDER BY
        CASE status WHEN 'on_mission' THEN 0 WHEN 'dispatched' THEN 1 WHEN 'available' THEN 2 ELSE 3 END,
        name LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    const count = await query(`SELECT COUNT(*) FROM rescue_teams ${where}`, params);

    res.json({ data: rows, total: Number(count.rows[0].count), limit, offset });
  } catch (err) { next(err); }
});

// GET /api/teams/:id/location — live location
router.get('/:id/location', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT id, name, current_latitude, current_longitude, status, last_location_update FROM rescue_teams WHERE id = $1',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Team not found' });
    res.json({ team: rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/teams/:id/status — update status
router.put('/:id/status', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { status, current_mission, current_latitude, current_longitude } = req.body;
    if (!status || !TEAM_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${TEAM_STATUSES.join(', ')}` });
    }

    const { rows } = await query(
      `UPDATE rescue_teams SET
        status = $1, current_mission = COALESCE($2, current_mission),
        current_latitude = COALESCE($3, current_latitude),
        current_longitude = COALESCE($4, current_longitude),
        last_location_update = CASE WHEN $3 IS NOT NULL THEN now() ELSE last_location_update END,
        assigned_sos_id = CASE WHEN $1 = 'available' THEN NULL ELSE assigned_sos_id END,
        updated_at = now()
       WHERE id = $5 RETURNING *`,
      [status, current_mission, current_latitude, current_longitude, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Team not found' });

    const io = req.app.get('io');
    if (io) broadcastTeamStatusChange(io, rows[0]);

    res.json({ team: rows[0] });
  } catch (err) { next(err); }
});

// POST /api/teams/:id/assign-incident — assign mission
router.post('/:id/assign-incident', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { incident_id, mission_description } = req.body;
    if (!incident_id) return res.status(400).json({ error: 'incident_id is required' });

    // Update team
    const { rows: teamRows } = await query(
      `UPDATE rescue_teams SET
        status = 'dispatched', assigned_sos_id = $1, current_mission = $2, updated_at = now()
       WHERE id = $3 AND status IN ('available','standby','returning') RETURNING *`,
      [incident_id, mission_description || 'Assigned to incident', req.params.id]
    );
    if (!teamRows[0]) return res.status(400).json({ error: 'Team not found or not available for dispatch' });

    // Update incident with assigned team
    await query('UPDATE incidents SET assigned_team_id = $1, updated_at = now() WHERE id = $2', [req.params.id, incident_id]);

    const io = req.app.get('io');
    if (io) broadcastTeamStatusChange(io, teamRows[0]);

    // Audit
    await query(
      `INSERT INTO audit_logs (actor_id, actor_type, action, target_table, target_id, meta)
       VALUES ($1, 'admin', 'team_dispatched', 'rescue_teams', $2, $3)`,
      [req.user.id, req.params.id, JSON.stringify({ incident_id, mission: mission_description })]
    );

    res.json({ team: teamRows[0] });
  } catch (err) { next(err); }
});

// GET /api/teams/:id/route — optimized route (placeholder for Mapbox integration)
router.get('/:id/route', async (req, res, next) => {
  try {
    const { destination_lat, destination_lng } = req.query;
    const { rows } = await query('SELECT current_latitude, current_longitude FROM rescue_teams WHERE id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Team not found' });

    const team = rows[0];
    if (!team.current_latitude || !destination_lat) {
      return res.status(400).json({ error: 'Team location and destination coordinates required' });
    }

    // Straight-line distance and ETA as fallback
    const R = 6371;
    const dLat = (Number(destination_lat) - team.current_latitude) * Math.PI / 180;
    const dLon = (Number(destination_lng) - team.current_longitude) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(team.current_latitude * Math.PI / 180) * Math.cos(Number(destination_lat) * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    const distanceKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const etaMinutes = Math.round(distanceKm / 30 * 60); // ~30 km/h avg

    res.json({
      route: {
        origin: { lat: team.current_latitude, lng: team.current_longitude },
        destination: { lat: Number(destination_lat), lng: Number(destination_lng) },
        distanceKm: Math.round(distanceKm * 10) / 10,
        etaMinutes,
        source: 'straight-line-estimate',
      },
    });
  } catch (err) { next(err); }
});

export default router;
