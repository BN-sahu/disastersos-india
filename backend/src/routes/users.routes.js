import { Router } from 'express';
import { query } from '../config/index.js';
import { requireAuth, requireRole, validatePagination, ADMIN_ROLES } from '../middleware/index.js';

const router = Router();

// GET /api/users — admin only
router.get('/', requireRole(...ADMIN_ROLES), validatePagination, async (req, res, next) => {
  try {
    const { limit, offset } = req.pagination;
    const { rows } = await query(
      'SELECT id, name, phone, email, preferred_language, is_guest, trust_score, created_at FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    const count = await query('SELECT COUNT(*) FROM users');
    res.json({ data: rows, total: Number(count.rows[0].count), limit, offset });
  } catch (err) { next(err); }
});

// GET /api/users/:id
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    // Users can only view their own profile unless admin
    const isAdmin = ADMIN_ROLES.includes(req.user.role);
    if (!isAdmin && req.user.id !== req.params.id) {
      return res.status(403).json({ error: 'You can only view your own profile' });
    }

    const { rows } = await query(
      'SELECT id, name, phone, email, preferred_language, is_guest, trust_score, created_at FROM users WHERE id = $1',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json({ user: rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/users/:id
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const isAdmin = ADMIN_ROLES.includes(req.user.role);
    if (!isAdmin && req.user.id !== req.params.id) {
      return res.status(403).json({ error: 'You can only update your own profile' });
    }

    const { name, email, preferred_language } = req.body;
    const { rows } = await query(
      `UPDATE users SET name = COALESCE($1, name), email = COALESCE($2, email),
        preferred_language = COALESCE($3, preferred_language), updated_at = now()
       WHERE id = $4 RETURNING id, name, phone, email, preferred_language`,
      [name, email, preferred_language, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json({ user: rows[0] });
  } catch (err) { next(err); }
});

export default router;
