const EARTH_RADIUS_KM = 6371;

/** Great-circle distance in kilometers between two lat/lng points. */
export function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/** Minimum distance (km) from a point to any point in a reference set. */
export function minDistanceToSetKm(lat, lng, referencePoints) {
  let min = Infinity;
  for (const p of referencePoints) {
    const d = haversineKm(lat, lng, p.lat, p.lng);
    if (d < min) min = d;
  }
  return Number.isFinite(min) ? Math.round(min * 10) / 10 : null;
}

/** Straight-line ETA in minutes at an assumed average speed (km/h). */
export function estimateEtaMinutes(distanceKm, avgSpeedKmh = 30) {
  if (distanceKm == null) return null;
  return Math.round((distanceKm / avgSpeedKmh) * 60);
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const isProd = process.env.NODE_ENV === 'production';

export const logger = {
  info: (...args) => console.log('[info]', ...args),
  warn: (...args) => console.warn('[warn]', ...args),
  error: (...args) => console.error('[error]', ...args),
  debug: (...args) => {
    if (!isProd) console.debug('[debug]', ...args);
  },
};
