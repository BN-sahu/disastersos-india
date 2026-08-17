import { query } from '../config/index.js';
import { getWeatherContext } from './weather.service.js';
import { getNewsContext } from './news.service.js';
import { getGeoFacts } from './maps.service.js';
import { getHistoricalSimilarity } from './historicalDisaster.service.js';
import { verifyWithGemini } from './gemini.service.js';
import { applyDecisionEngine, determineStatus } from './decisionEngine.service.js';
import { logger } from '../utils/index.js';

/**
 * Runs the full verification pipeline for a persisted SOS report and writes
 * the result. See docs/diagrams/sos-verification-sequence.mermaid for the flow.
 */
export async function runVerificationPipeline(sos) {
  const [weather, news, historical] = await Promise.all([
    getWeatherContext(sos.latitude, sos.longitude).catch((e) => (logger.warn('weather ctx failed', e.message), null)),
    getNewsContext(sos.district, sos.disaster_type).catch((e) => (logger.warn('news ctx failed', e.message), null)),
    getHistoricalSimilarity(sos.disaster_type, sos.latitude, sos.longitude).catch((e) => (logger.warn('historical ctx failed', e.message), null)),
  ]);
  const geoFacts = getGeoFacts(sos.latitude, sos.longitude);
  const context = { weather, news, historical, geoFacts };

  const reportForPrompt = {
    description: sos.description,
    address: sos.address,
    district: sos.district,
    state: sos.state,
    latitude: sos.latitude,
    longitude: sos.longitude,
    createdAt: sos.created_at,
    mediaUrls: sos.media_urls,
  };

  const geminiResult = await verifyWithGemini(sos.disaster_type, reportForPrompt, context);
  const { probability, severity, flags } = applyDecisionEngine(sos.disaster_type, geminiResult, context);
  const status = determineStatus({ probability, confidenceScore: geminiResult.confidenceScore });

  const result = {
    ...geminiResult,
    probability,
    severity,
    ruleBasedFlags: flags,
  };

  await persistResult(sos.id, result, context);
  await updateSosStatus(sos.id, status);

  return { result, status };
}

async function persistResult(sosId, result, context) {
  await query(
    `INSERT INTO verification_results
      (sos_id, is_genuine, probability, confidence_score, severity, reasoning, recommended_response,
       key_signals, data_sources_used, rule_based_flags, context_snapshot, model_version)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      sosId,
      result.isGenuine,
      result.probability,
      result.confidenceScore,
      result.severity,
      result.reasoning,
      result.recommendedResponse,
      JSON.stringify(result.keySignals || []),
      JSON.stringify(result.dataSourcesUsed || []),
      JSON.stringify(result.ruleBasedFlags || []),
      JSON.stringify(context),
      result.modelVersion,
    ]
  );
}

async function updateSosStatus(sosId, status) {
  await query(`UPDATE sos_reports SET status = $1, updated_at = now() WHERE id = $2`, [status, sosId]);
}
