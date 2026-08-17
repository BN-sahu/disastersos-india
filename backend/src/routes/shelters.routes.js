import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/index.js';
import { requireRole } from '../middleware/index.js';
import { rankSheltersByRoute } from '../services/maps.service.js';

const router = Router();

// Which shelter types are appropriate for each disaster type.
const RELEVANT_TYPES = {
  earthquake: ['open_ground', 'hospital'],
  flood: ['relief_camp', 'high_ground'],
  heavy_rain: ['relief_camp'],
  cyclone: ['relief_camp'],
  tsunami: ['high_ground'],
  landslide: ['relief_camp'],
  fire: ['hospital', 'open_ground'],
  building_collapse: ['hospital'],
  other: ['relief_camp', 'hospital'],
};

router.get('/nearest', async (req, res, next) => {
  try {
    const { lat, lng, disasterType } = req.query;
    if (!lat || !lng) return res.status(400).json({ error: 'lat and lng are required' });

    const types = RELEVANT_TYPES[disasterType] || ['relief_camp', 'hospital'];
    const { rows } = await query(
      `SELECT * FROM shelters WHERE type = ANY($1) AND status = 'active'
       ORDER BY location <-> ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography
       LIMIT 10`,
      [types, Number(lng), Number(lat)]
    );

    const ranked = await rankSheltersByRoute({ latitude: Number(lat), longitude: Number(lng) }, rows);
    res.json({ shelters: ranked.slice(0, 5) });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { district, type } = req.query;
    const conditions = [];
    const params = [];
    if (district) { params.push(district); conditions.push(`district = $${params.length}`); }
    if (type) { params.push(type); conditions.push(`type = $${params.length}`); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await query(`SELECT * FROM shelters ${where} ORDER BY name`, params);
    res.json({ shelters: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('district_officer', 'state_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { name, type, latitude, longitude, capacity, contactNumber, district, state } = req.body;
    if (!name || !type || latitude == null || longitude == null) {
      return res.status(400).json({ error: 'name, type, latitude, longitude are required' });
    }
    const { rows } = await query(
      `INSERT INTO shelters (id, name, type, latitude, longitude, capacity, contact_number, district, state)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [uuid(), name, type, latitude, longitude, capacity || null, contactNumber || null, district || null, state || null]
    );
    res.status(201).json({ shelter: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
