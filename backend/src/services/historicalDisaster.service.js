import { query } from '../config/index.js';
import { logger } from '../utils/index.js';

const DEFAULT_RADIUS_KM = 50;
const YEARS_BACK = 10;

/**
 * Returns { count, mostRecentYear, similarityScore } for the given type/location,
 * or null if the DB isn't reachable. Similarity is a simple, explainable heuristic:
 * event count (capped), weighted by recency and severity — swap for a learned/
 * embedding-based model later without changing the interface.
 */
export async function getHistoricalSimilarity(disasterType, latitude, longitude, radiusKm = DEFAULT_RADIUS_KM) {
  try {
    const { rows } = await query(
      `SELECT event_date, severity
       FROM historical_disasters
       WHERE disaster_type = $1
         AND location IS NOT NULL
         AND ST_DWithin(location, ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography, $4 * 1000)
         AND event_date >= (CURRENT_DATE - ($5 || ' years')::interval)
       ORDER BY event_date DESC`,
      [disasterType, longitude, latitude, radiusKm, YEARS_BACK]
    );

    if (rows.length === 0) return { count: 0, mostRecentYear: null, similarityScore: 0 };

    const severityWeight = { extreme: 5, critical: 4, high: 3, medium: 2, low: 1, very_low: 0.5 };
    const now = new Date();
    let score = 0;
    for (const row of rows) {
      const yearsAgo = row.event_date ? (now - new Date(row.event_date)) / (1000 * 60 * 60 * 24 * 365) : YEARS_BACK;
      const recencyWeight = Math.max(0.2, 1 - yearsAgo / YEARS_BACK);
      score += (severityWeight[row.severity] || 1) * recencyWeight;
    }
    const similarityScore = Math.min(100, Math.round(score * 8));

    return {
      count: rows.length,
      mostRecentYear: rows[0].event_date ? new Date(rows[0].event_date).getFullYear() : null,
      similarityScore,
    };
  } catch (err) {
    logger.warn('Historical similarity query failed:', err.message);
    return null;
  }
}
