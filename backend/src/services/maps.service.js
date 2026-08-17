import { config } from '../config/index.js';
import { logger, haversineKm, minDistanceToSetKm, estimateEtaMinutes } from '../utils/index.js';

// ── Simplified reference geometry ───────────────────────────────────────
// These are deliberately lightweight point-based approximations, good
// enough to drive the Decision Engine's hard constraints (e.g. "tsunami
// >50km inland") without a full GIS dataset. For production precision,
// replace with real coastline/river-course geometry from Survey of India
// / OpenStreetMap waterways, and official GSI/BIS seismic-zone shapefiles.

const COASTAL_REFERENCE_POINTS = [
  { lat: 23.0333, lng: 70.2167 }, // Kandla, Gujarat
  { lat: 19.076, lng: 72.8777 }, // Mumbai
  { lat: 16.9902, lng: 73.312 }, // Ratnagiri
  { lat: 15.4909, lng: 73.8278 }, // Goa
  { lat: 12.9141, lng: 74.856 }, // Mangalore
  { lat: 9.9312, lng: 76.2673 }, // Kochi
  { lat: 8.5241, lng: 76.9366 }, // Thiruvananthapuram
  { lat: 8.0883, lng: 77.5385 }, // Kanyakumari
  { lat: 8.7642, lng: 78.1348 }, // Tuticorin
  { lat: 9.2876, lng: 79.3129 }, // Rameswaram
  { lat: 13.0827, lng: 80.2707 }, // Chennai
  { lat: 14.4426, lng: 79.9865 }, // Nellore coast
  { lat: 17.6868, lng: 83.2185 }, // Visakhapatnam
  { lat: 19.8135, lng: 85.8312 }, // Puri
  { lat: 20.3167, lng: 86.6167 }, // Paradip
  { lat: 21.627, lng: 87.51 }, // Digha
  { lat: 22.5726, lng: 88.3639 }, // Kolkata delta
];

const RIVER_REFERENCE_POINTS = [
  { lat: 25.3176, lng: 82.9739 }, // Ganga at Varanasi
  { lat: 25.5941, lng: 85.1376 }, // Ganga at Patna
  { lat: 26.1445, lng: 91.7362 }, // Brahmaputra at Guwahati
  { lat: 28.7041, lng: 77.1025 }, // Yamuna at Delhi
  { lat: 17.0005, lng: 81.804 }, // Godavari at Rajahmundry
  { lat: 16.5062, lng: 80.648 }, // Krishna at Vijayawada
  { lat: 10.7905, lng: 78.7047 }, // Cauvery at Tiruchirappalli
  { lat: 21.7051, lng: 72.9959 }, // Tapi at Surat
  { lat: 21.7645, lng: 72.9289 }, // Narmada near Bharuch
  { lat: 20.4625, lng: 85.8828 }, // Mahanadi at Cuttack
];

// Approximate BIS seismic-zone classification by broad region (Zone V = highest risk).
function getSeismicZone(lat, lng) {
  const inHimalayanBelt = lat > 28 && lng > 74 && lng < 97;
  const inNortheast = lat > 22 && lat < 29.5 && lng > 89 && lng < 97;
  const inKutch = lat > 22 && lat < 24.5 && lng > 68 && lng < 71.5;
  const inAndaman = lat > 6 && lat < 14 && lng > 92 && lng < 94;
  if (inHimalayanBelt || inNortheast || inKutch || inAndaman) return 'Zone V';
  const inModerateBelt = (lat > 24 && lat < 28) || (lng > 76 && lng < 88 && lat > 20 && lat < 28);
  if (inModerateBelt) return 'Zone IV';
  return 'Zone II-III';
}

export function getGeoFacts(latitude, longitude) {
  return {
    distanceToCoastKm: minDistanceToSetKm(latitude, longitude, COASTAL_REFERENCE_POINTS),
    distanceToRiverKm: minDistanceToSetKm(latitude, longitude, RIVER_REFERENCE_POINTS),
    seismicZone: getSeismicZone(latitude, longitude),
  };
}

/** Sorts shelters by distance and adds an ETA. Uses Google Directions when a key is present, otherwise straight-line. */
export async function rankSheltersByRoute(origin, shelters) {
  const withDistance = shelters.map((s) => {
    const distanceKm = haversineKm(origin.latitude, origin.longitude, s.latitude, s.longitude);
    return { ...s, distanceKm: Math.round(distanceKm * 10) / 10, etaMinutes: estimateEtaMinutes(distanceKm) };
  });
  withDistance.sort((a, b) => a.distanceKm - b.distanceKm);

  if (config.googleMapsApiKey && withDistance.length > 0) {
    try {
      const top = withDistance[0];
      const eta = await getDirectionsEtaMinutes(origin, top);
      if (eta != null) top.etaMinutes = eta;
      top.routeSource = 'google_directions';
    } catch (err) {
      logger.warn('Google Directions call failed, using straight-line ETA:', err.message);
    }
  }
  return withDistance;
}

async function getDirectionsEtaMinutes(origin, dest) {
  const url =
    `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.latitude},${origin.longitude}` +
    `&destination=${dest.latitude},${dest.longitude}&key=${config.googleMapsApiKey}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Directions API responded ${res.status}`);
  const data = await res.json();
  const seconds = data.routes?.[0]?.legs?.[0]?.duration?.value;
  return seconds ? Math.round(seconds / 60) : null;
}

export async function reverseGeocode(latitude, longitude) {
  if (!config.googleMapsApiKey) return null;
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${config.googleMapsApiKey}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Geocoding API responded ${res.status}`);
    const data = await res.json();
    return data.results?.[0]?.formatted_address || null;
  } catch (err) {
    logger.warn('Reverse geocode failed:', err.message);
    return null;
  }
}
