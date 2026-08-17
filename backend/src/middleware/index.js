import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { config } from '../config/index.js';
import { logger } from '../utils/index.js';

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

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  logger.error(err.message, config.nodeEnv !== 'production' ? err.stack : undefined);
  const status = err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
}
