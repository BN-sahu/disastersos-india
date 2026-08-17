import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/index.js';
import { requireRole } from '../middleware/index.js';
import { runVerificationPipeline } from '../services/verification.service.js';

const router = Router();

const DISASTER_TYPES = [
  'earthquake', 'flood', 'heavy_rain', 'cyclone', 'tsunami', 'landslide', 'fire', 'building_collapse', 'other',
];

router.post('/', async (req, res, next) => {
  try {
    const { disasterType, description, latitude, longitude, address, district, state, mediaUrls, deviceInfo } = req.body;

    if (!disasterType || !DISASTER_TYPES.includes(disasterType)) {
      return res.status(400).json({ error: `disasterType must be one of: ${DISASTER_TYPES.join(', ')}` });
    }
    if (latitude == null || longitude == null) {
      return res.status(400).json({ error: 'latitude and longitude are required' });
    }

    const userId = req.user && req.user.role !== 'guest' ? req.user.id : null;
    const isGuest = !req.user || req.user.role === 'guest';

    const { rows } = await query(
      `INSERT INTO sos_reports
        (id, user_id, disaster_type, description, media_urls, latitude, longitude, address, district, state, device_info, is_guest_report)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        uuid(), userId, disasterType, description || null, JSON.stringify(mediaUrls || []),
        latitude, longitude, address || null, district || null, state || null,
        JSON.stringify(deviceInfo || {}), isGuest,
      ]
    );
    const sos = rows[0];

    // NOTE: this runs synchronously for reference-implementation simplicity.
    // At scale, acknowledge instantly and process async — see docs/operations.md.
    const { result, status } = await runVerificationPipeline(sos);

    res.status(201).json({ sos: { ...sos, status }, verification: result });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM sos_reports WHERE id = $1', [req.params.id]);
    const sos = rows[0];
    if (!sos) return res.status(404).json({ error: 'SOS report not found' });

    const verification = await query(
      'SELECT * FROM verification_results WHERE sos_id = $1 ORDER BY verified_at DESC LIMIT 1',
      [sos.id]
    );
    res.json({ sos, verification: verification.rows[0] || null });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { status, disasterType, district, limit = 25, offset = 0 } = req.query;
    const isAdmin = req.user && ['district_officer', 'state_admin', 'super_admin'].includes(req.user.role);

    const conditions = [];
    const params = [];
    if (!isAdmin) {
      if (!req.user) return res.status(401).json({ error: 'Authentication required' });
      params.push(req.user.id);
      conditions.push(`user_id = $${params.length}`);
    }
    if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
    if (disasterType) { params.push(disasterType); conditions.push(`disaster_type = $${params.length}`); }
    if (district) { params.push(district); conditions.push(`district = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const lim = Math.min(Number(limit) || 25, 100);
    const off = Number(offset) || 0;

    const { rows } = await query(
      `SELECT * FROM sos_reports ${where} ORDER BY created_at DESC LIMIT ${lim} OFFSET ${off}`,
      params
    );
    const count = await query(`SELECT COUNT(*) FROM sos_reports ${where}`, params);

    res.json({ data: rows, total: Number(count.rows[0].count), limit: lim, offset: off });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', requireRole('district_officer', 'state_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    if (!status || !reason) return res.status(400).json({ error: 'status and reason are required' });

    const { rows } = await query(
      'UPDATE sos_reports SET status = $1, updated_at = now() WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'SOS report not found' });

    await query(
      `INSERT INTO audit_logs (actor_id, actor_type, action, target_table, target_id, reason)
       VALUES ($1,'admin','status_override','sos_reports',$2,$3)`,
      [req.user.id, req.params.id, reason]
    );

    res.json({ sos: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reverify', requireRole('district_officer', 'state_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM sos_reports WHERE id = $1', [req.params.id]);
    const sos = rows[0];
    if (!sos) return res.status(404).json({ error: 'SOS report not found' });

    const { result, status } = await runVerificationPipeline(sos);
    res.json({ sos: { ...sos, status }, verification: result });
  } catch (err) {
    next(err);
  }
});

export default router;
