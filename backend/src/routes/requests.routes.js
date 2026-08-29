import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/index.js';
import { requireAuth, requireRole, validatePagination, RESPONDER_ROLES, COORDINATOR_ROLES } from '../middleware/index.js';
import { broadcastRequestCreated, broadcastRequestAssigned, broadcastRequestCompleted } from '../sockets/index.js';

const router = Router();

const REQUEST_TYPES = ['medical','food_water','rescue','evacuation','shelter','missing_person','clothing','sanitation','other'];
const PRIORITIES = ['low','medium','high','critical','life_threatening'];

// GET /api/requests — list with filters
router.get('/', validatePagination, async (req, res, next) => {
  try {
    const { type, priority, status, disaster_id } = req.query;
    const { limit, offset } = req.pagination;
    const conditions = [];
    const params = [];

    if (type) { params.push(type); conditions.push(`type = $${params.length}`); }
    if (priority) { params.push(priority); conditions.push(`priority = $${params.length}`); }
    if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
    if (disaster_id) { params.push(disaster_id); conditions.push(`disaster_id = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT * FROM emergency_requests ${where} ORDER BY priority_score DESC, created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    const count = await query(`SELECT COUNT(*) FROM emergency_requests ${where}`, params);

    res.json({ data: rows, total: Number(count.rows[0].count), limit, offset });
  } catch (err) { next(err); }
});

// POST /api/requests — create emergency request
router.post('/', async (req, res, next) => {
  try {
    const { type, title, description, priority, disaster_id, incident_id, people_affected,
            latitude, longitude, address, contact_phone, contact_name } = req.body;

    if (!type || !title) return res.status(400).json({ error: 'type and title are required' });
    if (!REQUEST_TYPES.includes(type)) return res.status(400).json({ error: `type must be one of: ${REQUEST_TYPES.join(', ')}` });

    const priorityScore = calculateRequestPriority(priority || 'medium', people_affected || 1, type);

    const { rows } = await query(
      `INSERT INTO emergency_requests (id, disaster_id, incident_id, requested_by, type, priority, title, description,
        people_affected, latitude, longitude, address, contact_phone, contact_name, priority_score)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
      [uuid(), disaster_id, incident_id, req.user?.id, type, priority || 'medium', title, description,
       people_affected || 1, latitude, longitude, address, contact_phone, contact_name, priorityScore]
    );

    const request = rows[0];
    const io = req.app.get('io');
    if (io) broadcastRequestCreated(io, request);

    res.status(201).json({ request });
  } catch (err) { next(err); }
});

// GET /api/requests/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM emergency_requests WHERE id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Request not found' });
    res.json({ request: rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/requests/:id/assign — assign team/resource
router.put('/:id/assign', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { assigned_team_id, notes } = req.body;
    const { rows } = await query(
      `UPDATE emergency_requests SET assigned_team_id = $1, status = 'assigned', assigned_at = now(),
        notes = COALESCE($2, notes), updated_at = now()
       WHERE id = $3 RETURNING *`,
      [assigned_team_id, notes, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Request not found' });

    const io = req.app.get('io');
    if (io) broadcastRequestAssigned(io, rows[0]);

    res.json({ request: rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/requests/:id/status — update status
router.put('/:id/status', requireRole(...COORDINATOR_ROLES), async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    if (!status) return res.status(400).json({ error: 'status is required' });

    const { rows } = await query(
      `UPDATE emergency_requests SET status = $1, notes = COALESCE($2, notes),
        completed_at = CASE WHEN $1 = 'completed' THEN now() ELSE completed_at END,
        updated_at = now()
       WHERE id = $3 RETURNING *`,
      [status, notes, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Request not found' });

    const io = req.app.get('io');
    if (status === 'completed' && io) broadcastRequestCompleted(io, rows[0]);

    res.json({ request: rows[0] });
  } catch (err) { next(err); }
});

// GET /api/requests/:id/priority — recalculate priority
router.get('/:id/priority', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM emergency_requests WHERE id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Request not found' });

    const newScore = calculateRequestPriority(rows[0].priority, rows[0].people_affected, rows[0].type);
    await query('UPDATE emergency_requests SET priority_score = $1, updated_at = now() WHERE id = $2', [newScore, req.params.id]);

    res.json({ request: { ...rows[0], priority_score: newScore } });
  } catch (err) { next(err); }
});

function calculateRequestPriority(priority, peopleAffected, type) {
  const priorityWeights = { low: 10, medium: 30, high: 60, critical: 85, life_threatening: 100 };
  const typeWeights = { rescue: 15, medical: 15, evacuation: 12, missing_person: 10, food_water: 8, shelter: 7, clothing: 3, sanitation: 4, other: 3 };
  const base = priorityWeights[priority] || 30;
  const typeBonus = typeWeights[type] || 3;
  const countBonus = Math.min(Math.log2(Math.max(peopleAffected, 1)) * 3, 15);
  return Math.min(Math.round(base + typeBonus + countBonus), 100);
}

export default router;
