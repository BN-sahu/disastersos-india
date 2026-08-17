import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { config, query } from '../config/index.js';
import { logger } from '../utils/index.js';
import { otpRateLimiter } from '../middleware/index.js';

const router = Router();

// In-memory OTP store for this reference implementation. In production, use
// Redis (shared across instances) with a short TTL.
const otpStore = new Map(); // phone -> { code, expiresAt }

function sign(payload) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

router.post('/otp/request', otpRateLimiter, async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: 'phone is required' });

    const code = String(Math.floor(100000 + Math.random() * 900000));
    otpStore.set(phone, { code, expiresAt: Date.now() + 5 * 60 * 1000 });

    // DEV ONLY: log instead of sending. In production, send via an SMS
    // gateway (e.g. MSG91, Twilio) — note the sender must be registered on
    // TRAI's DLT platform to legally send SMS in India. NEVER log or return
    // the OTP once a real gateway is wired up.
    if (config.nodeEnv !== 'production') {
      logger.debug(`[DEV ONLY] OTP for ${phone}: ${code}`);
    }

    res.json({ message: 'OTP sent' });
  } catch (err) {
    next(err);
  }
});

router.post('/otp/verify', async (req, res, next) => {
  try {
    const { phone, otp, name } = req.body;
    const entry = otpStore.get(phone);
    if (!entry || entry.code !== otp || entry.expiresAt < Date.now()) {
      return res.status(401).json({ error: 'Invalid or expired OTP' });
    }
    otpStore.delete(phone);

    const existing = await query('SELECT * FROM users WHERE phone = $1', [phone]);
    let user = existing.rows[0];
    if (!user) {
      const inserted = await query(
        `INSERT INTO users (id, name, phone, phone_verified) VALUES ($1,$2,$3,true) RETURNING *`,
        [uuid(), name || null, phone]
      );
      user = inserted.rows[0];
    } else if (!user.phone_verified) {
      await query('UPDATE users SET phone_verified = true WHERE id = $1', [user.id]);
    }

    const token = sign({ id: user.id, role: 'citizen', phone: user.phone });
    res.json({ token, user: { id: user.id, name: user.name, phone: user.phone } });
  } catch (err) {
    next(err);
  }
});

// Stub: verify a Firebase ID token server-side with the Firebase Admin SDK,
// then upsert the user by google_uid. Wiring this needs a real Firebase project.
router.post('/google', async (req, res) => {
  res.status(501).json({
    error: 'Google login requires Firebase Admin SDK credentials to be configured. See docs/architecture.md #5.',
  });
});

router.post('/guest', (req, res) => {
  const token = sign({ id: `guest-${uuid()}`, role: 'guest' });
  res.json({ token });
});

router.post('/admin/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

    const { rows } = await query('SELECT * FROM admin_users WHERE email = $1', [email]);
    const admin = rows[0];
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = sign({ id: admin.id, role: admin.role, district: admin.district, state: admin.state });
    res.json({ token, admin: { id: admin.id, name: admin.name, role: admin.role, district: admin.district } });
  } catch (err) {
    next(err);
  }
});

export default router;
