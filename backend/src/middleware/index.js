import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { config } from '../config/index.js';
import { logger } from '../utils/index.js';

// ─────────────────────────────────────────────────────────────
// Role definitions
// ─────────────────────────────────────────────────────────────
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  STATE_ADMIN: 'state_admin',
  DISTRICT_OFFICER: 'district_officer',
  RESPONDER: 'responder',
  NGO: 'ngo',
  VOLUNTEER: 'volunteer',
  CITIZEN: 'citizen',
  GUEST: 'guest',
};

export const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.STATE_ADMIN, ROLES.DISTRICT_OFFICER];
export const RESPONDER_ROLES = [...ADMIN_ROLES, ROLES.RESPONDER];
export const COORDINATOR_ROLES = [...RESPONDER_ROLES, ROLES.NGO];
export const ALL_AUTHENTICATED = [...COORDINATOR_ROLES, ROLES.VOLUNTEER, ROLES.CITIZEN];

/**
 * Reads a Bearer JWT if present and attaches req.user. Does NOT reject the
 * request if there's no token — guest access (e.g. anonymous SOS) is a
 * product requirement, so individual routes decide what they require via
 * `requireAuth` / `requireRole`.
 */
export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.slice(7), config.jwtSecret);
    } catch {
      // Invalid/expired token — treat as unauthenticated rather than erroring,
      // so an expired citizen session doesn't block a guest SOS fallback.
    }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

// ─────────────────────────────────────────────────────────────
// Rate limiters
// ─────────────────────────────────────────────────────────────

/**
 * Stricter limiter for SOS submission — this endpoint is a natural abuse
 * target, and abuse here has real cost (crowds out genuine reports during
 * an actual event). See docs/operations.md.
 */
export const sosRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many SOS submissions from this connection. If this is a real emergency, call 112.' },
});

export const generalRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

export const otpRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP requests. Try again later.' },
});

export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI request rate limit exceeded. Try again shortly.' },
});

// ─────────────────────────────────────────────────────────────
// File upload middleware
// ─────────────────────────────────────────────────────────────
const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: { fileSize: config.maxFileSize },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/wav', 'audio/webm', 'video/mp4', 'video/webm'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} not allowed`));
    }
  },
});

// ─────────────────────────────────────────────────────────────
// Validation helpers
// ─────────────────────────────────────────────────────────────
export function validateBody(...requiredFields) {
  return (req, res, next) => {
    const missing = requiredFields.filter((f) => req.body[f] == null || req.body[f] === '');
    if (missing.length > 0) {
      return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    }
    next();
  };
}

export function validateEnum(field, allowedValues) {
  return (req, res, next) => {
    const value = req.body[field] || req.query[field];
    if (value && !allowedValues.includes(value)) {
      return res.status(400).json({ error: `${field} must be one of: ${allowedValues.join(', ')}` });
    }
    next();
  };
}

export function validatePagination(req, res, next) {
  req.pagination = {
    limit: Math.min(Math.max(Number(req.query.limit) || 25, 1), 100),
    offset: Math.max(Number(req.query.offset) || 0, 0),
  };
  next();
}

// ─────────────────────────────────────────────────────────────
// Error handler
// ─────────────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  logger.error(err.message, config.nodeEnv !== 'production' ? err.stack : undefined);

  // Multer file size error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File too large. Maximum size is 10MB.' });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
}
