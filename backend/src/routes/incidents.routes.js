import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/index.js';
import { requireAuth, requireRole, validatePagination, RESPONDER_ROLES, COORDINATOR_ROLES } from '../middleware/index.js';
import { broadcastIncidentCreated, broadcastIncidentUpdated } from '../sockets/index.js';

const router = Router();

const INCIDENT_TYPES = [
  'flood_zone','building_collapse','stranded_persons','road_blockage','fire','medical_emergency',
  'infrastructure_damage','landslide','power_outage','water_contamination','gas_leak','other'
];
const SEVERITIES = ['low','medium','high','critical','extreme'];
const STATUSES = ['reported','confirmed','in_progress','resolved','false_alarm','duplicate','archived'];

// GET /api/incidents — list with filters
router.get('/', validatePagination, async (req, res, next) => {
  try {
    const { type, severity, status, disaster_id, search } = req.query;
    const { limit, offset } = req.pagination;
    const conditions = ['NOT is_deleted'];
    const params = [];

    if (type) { params.push(type); conditions.push(`type = $${params.length}`); }
    if (severity) { params.push(severity); conditions.push(`severity = $${params.length}`); }
    if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
    if (disaster_id) { params.push(disaster_id); conditions.push(`disaster_id = $${params.length}`); }
    if (search) { params.push(`%${search}%`); conditions.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length})`); }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const { rows } = await query(
      `SELECT * FROM incidents ${where} ORDER BY priority_score DESC, created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    const count = await query(`SELECT COUNT(*) FROM incidents ${where}`, params);

    res.json({ data: rows, total: Number(count.rows[0].count), limit, offset });
  } catch (err) { next(err); }
});

// POST /api/incidents — create incident (multi-modal)
router.post('/', async (req, res, next) => {
  try {
    const { title, description, type, severity, latitude, longitude, address, district, state,
            disaster_id, media_urls, audio_url, video_url, affected_count } = req.body;

    if (!title || !type) return res.status(400).json({ error: 'title and type are required' });
    if (latitude == null || longitude == null) return res.status(400).json({ error: 'latitude and longitude are required' });
    if (!INCIDENT_TYPES.includes(type)) return res.status(400).json({ error: `type must be one of: ${INCIDENT_TYPES.join(', ')}` });

    const priorityScore = calculatePriority(severity || 'medium', affected_count || 0, type);

    const { rows } = await query(
      `INSERT INTO incidents (id, disaster_id, reported_by, title, description, type, severity, latitude, longitude,
        address, district, state, media_urls, audio_url, video_url, affected_count, priority_score)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *`,
      [uuid(), disaster_id || null, req.user?.id || null, title, description, type, severity || 'medium',
       latitude, longitude, address, district, state, JSON.stringify(media_urls || []),
       audio_url, video_url, affected_count || 0, priorityScore]
    );

    const incident = rows[0];

    // Broadcast via WebSocket
    const io = req.app.get('io');
    if (io) broadcastIncidentCreated(io, incident);

    // Log audit
    await query(
      `INSERT INTO audit_logs (actor_id, actor_type, action, target_table, target_id, meta)
       VALUES ($1, $2, 'incident_created', 'incidents', $3, $4)`,
      [req.user?.id || null, req.user ? 'user' : 'system', incident.id, JSON.stringify({ type, severity: severity || 'medium' })]
    );

    res.status(201).json({ incident });
  } catch (err) { next(err); }
});

// GET /api/incidents/:id — detail with AI analysis
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM incidents WHERE id = $1 AND NOT is_deleted', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Incident not found' });

    // Get AI analysis log if exists
    const aiLogs = await query(
      'SELECT * FROM ai_analysis_log WHERE incident_id = $1 ORDER BY created_at DESC LIMIT 5',
      [req.params.id]
    );

    res.json({ incident: rows[0], aiAnalysis: aiLogs.rows });
  } catch (err) { next(err); }
});

// PUT /api/incidents/:id — update status/severity
router.put('/:id', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { severity, status, description, affected_count, assigned_team_id } = req.body;
    const { rows } = await query(
      `UPDATE incidents SET
        severity = COALESCE($1, severity), status = COALESCE($2, status),
        description = COALESCE($3, description), affected_count = COALESCE($4, affected_count),
        assigned_team_id = COALESCE($5, assigned_team_id),
        resolved_at = CASE WHEN $2 = 'resolved' THEN now() ELSE resolved_at END,
        updated_at = now()
       WHERE id = $6 AND NOT is_deleted RETURNING *`,
      [severity, status, description, affected_count, assigned_team_id, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Incident not found' });

    // Recalculate priority
    const incident = rows[0];
    const newPriority = calculatePriority(incident.severity, incident.affected_count, incident.type);
    await query('UPDATE incidents SET priority_score = $1 WHERE id = $2', [newPriority, incident.id]);
    incident.priority_score = newPriority;

    const io = req.app.get('io');
    if (io) broadcastIncidentUpdated(io, incident);

    // Audit
    await query(
      `INSERT INTO audit_logs (actor_id, actor_type, action, target_table, target_id, reason, meta)
       VALUES ($1, 'admin', 'incident_updated', 'incidents', $2, $3, $4)`,
      [req.user.id, incident.id, `Status: ${status || 'unchanged'}, Severity: ${severity || 'unchanged'}`,
       JSON.stringify({ severity, status })]
    );

    res.json({ incident });
  } catch (err) { next(err); }
});

// DELETE /api/incidents/:id — soft delete
router.delete('/:id', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { rows } = await query(
      'UPDATE incidents SET is_deleted = true, updated_at = now() WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Incident not found' });
    res.json({ message: 'Incident archived', id: rows[0].id });
  } catch (err) { next(err); }
});

function calculatePriority(severity, affectedCount, type) {
  const severityWeights = { low: 10, medium: 30, high: 60, critical: 85, extreme: 100 };
  const typeWeights = {
    medical_emergency: 15, building_collapse: 15, gas_leak: 12, fire: 12,
    stranded_persons: 10, flood_zone: 8, water_contamination: 8,
    road_blockage: 5, power_outage: 5, infrastructure_damage: 4, landslide: 6, other: 3,
  };
  const base = severityWeights[severity] || 30;
  const typeBonus = typeWeights[type] || 3;
  const countBonus = Math.min(Math.log2(Math.max(affectedCount, 1)) * 3, 15);
  return Math.min(Math.round(base + typeBonus + countBonus), 100);
}

export default router;
