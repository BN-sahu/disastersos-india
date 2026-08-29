import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/index.js';
import { requireAuth, requireRole, validatePagination, RESPONDER_ROLES, COORDINATOR_ROLES } from '../middleware/index.js';
import { broadcastResourceAllocated, broadcastResourceShortage } from '../sockets/index.js';

const router = Router();

// GET /api/resources — inventory
router.get('/', validatePagination, async (req, res, next) => {
  try {
    const { category, status, district } = req.query;
    const { limit, offset } = req.pagination;
    const conditions = [];
    const params = [];

    if (category) { params.push(category); conditions.push(`category = $${params.length}`); }
    if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
    if (district) { params.push(district); conditions.push(`district = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT * FROM resources ${where} ORDER BY
        CASE status WHEN 'depleted' THEN 0 WHEN 'critical' THEN 1 WHEN 'low_stock' THEN 2 ELSE 3 END,
        category, name
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    const count = await query(`SELECT COUNT(*) FROM resources ${where}`, params);

    res.json({ data: rows, total: Number(count.rows[0].count), limit, offset });
  } catch (err) { next(err); }
});

// POST /api/resources — add resource
router.post('/', requireRole(...COORDINATOR_ROLES), async (req, res, next) => {
  try {
    const { name, category, quantity, unit, minimum_stock, latitude, longitude,
            warehouse_name, address, district, state } = req.body;
    if (!name || !category) return res.status(400).json({ error: 'name and category are required' });

    const qty = Number(quantity) || 0;
    const { rows } = await query(
      `INSERT INTO resources (id, name, category, quantity, unit, available, minimum_stock,
        latitude, longitude, warehouse_name, address, district, state, managed_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [uuid(), name, category, qty, unit || 'units', qty, minimum_stock || 0,
       latitude, longitude, warehouse_name, address, district, state, req.user.id]
    );
    res.status(201).json({ resource: rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/resources/:id — update quantity/location
router.put('/:id', requireRole(...COORDINATOR_ROLES), async (req, res, next) => {
  try {
    const { quantity, available, minimum_stock, status, warehouse_name, address } = req.body;
    const { rows } = await query(
      `UPDATE resources SET
        quantity = COALESCE($1, quantity), available = COALESCE($2, available),
        minimum_stock = COALESCE($3, minimum_stock), status = COALESCE($4, status),
        warehouse_name = COALESCE($5, warehouse_name), address = COALESCE($6, address),
        updated_at = now()
       WHERE id = $7 RETURNING *`,
      [quantity, available, minimum_stock, status, warehouse_name, address, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Resource not found' });

    // Check for shortage
    const resource = rows[0];
    if (resource.available <= resource.minimum_stock && resource.status !== 'depleted') {
      const newStatus = resource.available === 0 ? 'depleted' : resource.available <= resource.minimum_stock / 2 ? 'critical' : 'low_stock';
      await query('UPDATE resources SET status = $1 WHERE id = $2', [newStatus, resource.id]);
      resource.status = newStatus;

      const io = req.app.get('io');
      if (io) broadcastResourceShortage(io, resource);
    }

    res.json({ resource });
  } catch (err) { next(err); }
});

// GET /api/resources/allocate — allocation recommendations
router.get('/allocate', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { incident_id } = req.query;
    // Get available resources sorted by proximity if incident location is known
    let resources;
    if (incident_id) {
      const incident = await query('SELECT latitude, longitude FROM incidents WHERE id = $1', [incident_id]);
      if (incident.rows[0]?.latitude) {
        const { latitude, longitude } = incident.rows[0];
        resources = await query(
          `SELECT *, ST_Distance(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) / 1000 as distance_km
           FROM resources WHERE available > 0
           ORDER BY ST_Distance(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) LIMIT 20`,
          [longitude, latitude]
        );
      }
    }
    if (!resources) {
      resources = await query('SELECT * FROM resources WHERE available > 0 ORDER BY category, name LIMIT 50');
    }
    res.json({ recommendations: resources.rows });
  } catch (err) { next(err); }
});

// POST /api/resources/:id/allocate — allocate to incident
router.post('/:id/allocate', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { incident_id, request_id, quantity, notes } = req.body;
    const qty = Number(quantity);
    if (!qty || qty <= 0) return res.status(400).json({ error: 'Valid quantity is required' });

    // Check availability
    const resource = await query('SELECT * FROM resources WHERE id = $1', [req.params.id]);
    if (!resource.rows[0]) return res.status(404).json({ error: 'Resource not found' });
    if (resource.rows[0].available < qty) {
      return res.status(400).json({ error: `Only ${resource.rows[0].available} available` });
    }

    // Create allocation
    const { rows: allocRows } = await query(
      `INSERT INTO resource_allocations (id, resource_id, incident_id, request_id, quantity, allocated_by, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [uuid(), req.params.id, incident_id, request_id, qty, req.user.id, notes]
    );

    // Update resource counts
    const { rows: updatedResource } = await query(
      `UPDATE resources SET available = available - $1, allocated = allocated + $1, updated_at = now()
       WHERE id = $2 RETURNING *`,
      [qty, req.params.id]
    );

    // Check for shortage after allocation
    const r = updatedResource[0];
    if (r.available <= r.minimum_stock) {
      const newStatus = r.available === 0 ? 'depleted' : r.available <= r.minimum_stock / 2 ? 'critical' : 'low_stock';
      await query('UPDATE resources SET status = $1 WHERE id = $2', [newStatus, r.id]);
      r.status = newStatus;
      const io = req.app.get('io');
      if (io) broadcastResourceShortage(io, r);
    }

    const io = req.app.get('io');
    if (io) broadcastResourceAllocated(io, { allocation: allocRows[0], resource: r });

    // Audit
    await query(
      `INSERT INTO audit_logs (actor_id, actor_type, action, target_table, target_id, meta)
       VALUES ($1, 'admin', 'resource_allocated', 'resource_allocations', $2, $3)`,
      [req.user.id, allocRows[0].id, JSON.stringify({ resource_id: req.params.id, quantity: qty, incident_id })]
    );

    res.status(201).json({ allocation: allocRows[0], resource: r });
  } catch (err) { next(err); }
});

export default router;
