import 'dotenv/config';
import pg from 'pg';

const required = ['DATABASE_URL', 'JWT_SECRET'];
for (const key of required) {
  if (!process.env[key]) {
    // eslint-disable-next-line no-console
    console.warn(`[config] Warning: ${key} is not set. Using an insecure default where possible.`);
  }
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',

  databaseUrl: process.env.DATABASE_URL,

  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  geminiApiKey: process.env.GEMINI_API_KEY || null,
  // Google's Gemini lineup has churned quickly (models have been retired
  // within months of release) — keep this configurable and check
  // https://ai.google.dev/gemini-api/docs/models before deploying.
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash',

  openWeatherApiKey: process.env.OPENWEATHER_API_KEY || null,
  newsApiKey: process.env.NEWSAPI_KEY || null,
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || null,

  // Mapbox — used for map display, route optimization, and geocoding
  mapboxToken: process.env.MAPBOX_TOKEN || null,

  // File uploads
  maxFileSize: Number(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB
  uploadDir: process.env.UPLOAD_DIR || './uploads',

  // AI summary refresh interval (ms)
  aiSummaryInterval: Number(process.env.AI_SUMMARY_INTERVAL) || 30000, // 30s default

  // Redis — used for Socket.IO adapter, caching, and presence tracking
  redisUrl: process.env.REDIS_URL || null,
};

if (config.nodeEnv === 'production' && config.jwtSecret === 'dev-only-insecure-secret-change-me') {
  throw new Error('JWT_SECRET must be set to a real secret in production.');
}

const { Pool } = pg;

export const pool = config.databaseUrl
  ? new Pool({
      connectionString: config.databaseUrl,
      ssl: config.nodeEnv === 'production' ? { rejectUnauthorized: false } : false,
    })
  : null;

/**
 * Thin query helper. Throws if the pool isn't configured, so failures are
 * loud in dev rather than silently returning empty data.
 */
export async function query(text, params = []) {
  if (!pool) throw new Error('DATABASE_URL is not configured.');
  return pool.query(text, params);
}
