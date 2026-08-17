import { clamp } from '../utils/index.js';

/**
 * Applies deterministic, hard physical/geographic constraints on top of the
 * AI's verdict. These can only make the result MORE conservative — they cap
 * probability/severity down, never inflate it up. See
 * docs/ai-verification-engine.md for the rationale and the full per-type table.
 */
export function applyDecisionEngine(disasterType, geminiResult, context) {
  const flags = [];
  let probability = geminiResult.probability;

  const coastKm = context.geoFacts?.distanceToCoastKm;
  const riverKm = context.geoFacts?.distanceToRiverKm;
  const seismicZone = context.geoFacts?.seismicZone;
  const rainfall = context.weather?.rainfall72hMm;

  if (disasterType === 'tsunami' && coastKm != null && coastKm > 50) {
    flags.push(`Location is ~${coastKm}km from the nearest coastline — tsunami risk is not physically plausible this far inland.`);
    probability = Math.min(probability, 5);
  }

  if (disasterType === 'earthquake' && seismicZone === 'Zone II-III' && probability > 60) {
    flags.push(`Location falls in a lower BIS seismic-risk zone (${seismicZone}) — moderating probability pending confirmed seismic-network data.`);
    probability = Math.min(probability, probability * 0.65);
  }

  if ((disasterType === 'flood' || disasterType === 'heavy_rain') && rainfall != null && rainfall < 15 && (riverKm == null || riverKm > 8)) {
    flags.push(`Low recent rainfall (${rainfall}mm/72h) and no nearby major water body — moderating probability.`);
    probability = Math.min(probability, probability * 0.6);
  }

  if (disasterType === 'landslide') {
    const knownLandslideZone = seismicZone === 'Zone V' || seismicZone === 'Zone IV'; // rough proxy: hill/mountain belts overlap with these zones
    if (!knownLandslideZone && probability > 50) {
      flags.push('Location does not fall within a typical hill/mountain landslide-prone belt — moderating probability.');
      probability = Math.min(probability, probability * 0.7);
    }
  }

  probability = clamp(Math.round(probability), 0, 100);

  // Severity can only be adjusted down when the Decision Engine reduced probability meaningfully.
  let severity = geminiResult.severity;
  const severityOrder = ['very_low', 'low', 'medium', 'high', 'critical', 'extreme'];
  if (flags.length > 0 && geminiResult.probability - probability > 25) {
    const idx = severityOrder.indexOf(severity);
    if (idx > 0) severity = severityOrder[idx - 1];
  }

  return { probability, severity, flags };
}

/**
 * Confidence is treated as a distinct axis from probability — see
 * docs/ai-verification-engine.md. Anything with low confidence routes to
 * human/field review regardless of how high or low the probability is,
 * because "not enough evidence either way" must never be silently collapsed
 * into a confident genuine/fake call.
 */
export function determineStatus({ probability, confidenceScore }) {
  if (confidenceScore == null || confidenceScore < 50) return 'verifying';
  if (probability >= 75) return 'verified_genuine';
  if (probability <= 20) return 'verified_fake';
  return 'verifying';
}
