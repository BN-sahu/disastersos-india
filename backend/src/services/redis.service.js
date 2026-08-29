import { createClient } from 'redis';
import { logger } from '../utils/index.js';
import { config } from '../config/index.js';

let redisClient = null;
let redisConnected = false;

/**
 * Initialize Redis client with graceful fallback.
 * If Redis is unavailable, the app continues without it.
 */
export async function initRedis() {
  const url = config.redisUrl || process.env.REDIS_URL;
  if (!url) {
    logger.info('[redis] No REDIS_URL configured — running without Redis');
    return null;
  }

  try {
    redisClient = createClient({ url });

    redisClient.on('error', (err) => {
      if (redisConnected) {
        logger.warn('[redis] Connection error:', err.message);
        redisConnected = false;
      }
    });

    redisClient.on('ready', () => {
      redisConnected = true;
      logger.info('[redis] Connected to', url);
    });

    redisClient.on('end', () => {
      redisConnected = false;
      logger.info('[redis] Disconnected');
    });

    await redisClient.connect();
    return redisClient;
  } catch (err) {
    logger.warn('[redis] Failed to connect:', err.message, '— continuing without Redis');
    redisClient = null;
    return null;
  }
}

/**
 * Get the Redis client (may be null if Redis is unavailable).
 */
export function getRedisClient() {
  return redisConnected ? redisClient : null;
}

/**
 * Presence tracking: mark a user as online.
 */
export async function setUserOnline(userId, role, socketId) {
  const client = getRedisClient();
  if (!client) return;

  try {
    const key = 'presence:online';
    const userData = JSON.stringify({ userId, role, socketId, since: Date.now() });
    await client.hSet(key, userId, userData);
    await client.expire(key, 3600); // TTL 1 hour
  } catch (err) {
    logger.warn('[redis] Failed to set user online:', err.message);
  }
}

/**
 * Presence tracking: mark a user as offline.
 */
export async function setUserOffline(userId) {
  const client = getRedisClient();
  if (!client) return;

  try {
    await client.hDel('presence:online', userId);
  } catch (err) {
    logger.warn('[redis] Failed to set user offline:', err.message);
  }
}

/**
 * Get all currently online users.
 */
export async function getOnlineUsers() {
  const client = getRedisClient();
  if (!client) return [];

  try {
    const entries = await client.hGetAll('presence:online');
    return Object.values(entries).map(v => {
      try { return JSON.parse(v); } catch { return null; }
    }).filter(Boolean);
  } catch (err) {
    logger.warn('[redis] Failed to get online users:', err.message);
    return [];
  }
}

/**
 * Cache a value with TTL (seconds).
 */
export async function cacheSet(key, value, ttlSeconds = 60) {
  const client = getRedisClient();
  if (!client) return;

  try {
    await client.setEx(`cache:${key}`, ttlSeconds, JSON.stringify(value));
  } catch (err) {
    logger.warn('[redis] Cache set failed:', err.message);
  }
}

/**
 * Get a cached value. Returns null if not cached or Redis unavailable.
 */
export async function cacheGet(key) {
  const client = getRedisClient();
  if (!client) return null;

  try {
    const val = await client.get(`cache:${key}`);
    return val ? JSON.parse(val) : null;
  } catch (err) {
    logger.warn('[redis] Cache get failed:', err.message);
    return null;
  }
}
