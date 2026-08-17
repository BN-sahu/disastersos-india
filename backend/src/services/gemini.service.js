import { config } from '../config/index.js';
import { logger, clamp } from '../utils/index.js';

// Which context fields matter for each disaster type — keeps prompts focused
// instead of dumping every possible signal into every request. See
// docs/ai-verification-engine.md for the full checklist this mirrors.
const DISASTER_CONTEXT_FIELDS = {
  earthquake: ['geoFacts', 'historical', 'news'],
  flood: ['weather', 'geoFacts', 'historical', 'news'],
  heavy_rain: ['weather', 'news'],
  cyclone: ['weather', 'news'],
  tsunami: ['geoFacts', 'weather', 'news'],
  landslide: ['weather', 'geoFacts', 'historical', 'news'],
  fire: ['weather', 'news'],
  building_collapse: ['weather', 'news'],
  other: ['weather', 'historical', 'news'],
};

const SYSTEM_PROMPT = `You are an expert disaster verification analyst for India's national emergency response system.
Assess whether a citizen-submitted SOS report describes a genuine disaster, using only the evidence provided.
Be calibrated and conservative:
- Do not treat a report as genuine just because it reads as urgent or plausible — require corroborating evidence.
- Do not treat a report as fake just because evidence is thin — reflect that as a LOW confidenceScore, not a low probability.
- Physical/geographic implausibility should sharply lower probability regardless of how the narrative reads.
- When multiple independent sources corroborate, both probability and confidence should be high.
Respond ONLY with valid JSON matching exactly this schema, no prose outside the JSON:
{
  "isGenuine": boolean,
  "probability": number (0-100),
  "confidenceScore": number (0-100),
  "severity": "very_low"|"low"|"medium"|"high"|"critical"|"extreme",
  "reasoning": string,
  "recommendedResponse": string,
  "keySignals": string[],
  "dataSourcesUsed": string[]
}`;

export function buildPrompt(disasterType, report, context) {
  const fields = DISASTER_CONTEXT_FIELDS[disasterType] || DISASTER_CONTEXT_FIELDS.other;
  const lines = [
    `DISASTER TYPE: ${disasterType}`,
    'CITIZEN REPORT:',
    `- Description: "${report.description || '(none provided)'}"`,
    `- Location: ${report.address || 'unknown address'}, ${report.district || ''}, ${report.state || ''} (${report.latitude}, ${report.longitude})`,
    `- Reported at: ${report.createdAt || new Date().toISOString()}`,
    `- Media attached: ${report.mediaUrls?.length || 0} file(s)`,
  ];

  if (fields.includes('weather') && context.weather) {
    lines.push(
      'WEATHER CONTEXT (last ~72 hours):',
      `- Rainfall total: ${context.weather.rainfall72hMm ?? 'unknown'} mm`,
      `- Current conditions: ${context.weather.summary ?? 'unknown'}`,
      `- Source: ${context.weather.source ?? 'unknown'}`
    );
  }

  if (fields.includes('geoFacts') && context.geoFacts) {
    lines.push(
      'GEOGRAPHIC CONTEXT:',
      `- Distance to coast: ${context.geoFacts.distanceToCoastKm ?? 'unknown'} km`,
      `- Distance to nearest major river reference point: ${context.geoFacts.distanceToRiverKm ?? 'unknown'} km`,
      `- Approximate seismic zone (BIS classification): ${context.geoFacts.seismicZone ?? 'unknown'}`
    );
  }

  if (fields.includes('historical') && context.historical) {
    lines.push(
      `HISTORICAL PATTERN (same type, ~50km radius, last 10 years):`,
      `- Recorded events: ${context.historical.count ?? 0}. Most recent: ${context.historical.mostRecentYear ?? 'none'}.`,
      `- Historical similarity score: ${context.historical.similarityScore ?? 0}/100`
    );
  }

  if (fields.includes('news') && context.news) {
    lines.push('NEWS CONTEXT:', `- ${context.news.summary ?? 'No relevant articles found.'}`);
  }

  lines.push('TASK: Return JSON per the schema. No text outside the JSON object.');
  return lines.join('\n');
}

export async function verifyWithGemini(disasterType, report, context) {
  if (!config.geminiApiKey) {
    return mockVerify(disasterType, report, context);
  }

  const prompt = buildPrompt(disasterType, report, context);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`;

  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      },
      8000
    );
    if (!res.ok) throw new Error(`Gemini API responded ${res.status}`);
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini response had no text content');
    return normalize(JSON.parse(text), `gemini:${config.geminiModel}`);
  } catch (err) {
    logger.warn('Gemini verification failed, falling back to rule-based mock:', err.message);
    return mockVerify(disasterType, report, context);
  }
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

function normalize(raw, modelVersion) {
  return {
    isGenuine: Boolean(raw.isGenuine),
    probability: clamp(Number(raw.probability) || 0, 0, 100),
    confidenceScore: clamp(Number(raw.confidenceScore) || 0, 0, 100),
    severity: raw.severity || 'low',
    reasoning: raw.reasoning || '',
    recommendedResponse: raw.recommendedResponse || '',
    keySignals: Array.isArray(raw.keySignals) ? raw.keySignals : [],
    dataSourcesUsed: Array.isArray(raw.dataSourcesUsed) ? raw.dataSourcesUsed : [],
    modelVersion,
  };
}

/**
 * Deterministic, no-API-key heuristic so the whole app is runnable and
 * demoable without any Gemini access. Intentionally simple and explainable —
 * it is NOT meant to approximate Gemini's reasoning quality, just to keep
 * the pipeline functional end-to-end in dev.
 */
function mockVerify(disasterType, report, context) {
  let score = 40;
  const signals = [];

  const rainfall = context.weather?.rainfall72hMm;
  if (disasterType === 'flood' || disasterType === 'heavy_rain') {
    if (rainfall != null) {
      if (rainfall > 100) {
        score += 35;
        signals.push(`Heavy rainfall recorded (${rainfall}mm/72h)`);
      } else if (rainfall > 40) {
        score += 15;
        signals.push(`Moderate rainfall recorded (${rainfall}mm/72h)`);
      } else {
        score -= 15;
      }
    }
    if (context.geoFacts?.distanceToRiverKm != null && context.geoFacts.distanceToRiverKm < 5) {
      score += 10;
      signals.push('Near a major water body');
    }
  }

  if (disasterType === 'earthquake') {
    if (context.geoFacts?.seismicZone === 'Zone V' || context.geoFacts?.seismicZone === 'Zone IV') {
      score += 20;
      signals.push(`Located in a higher seismic-risk zone (${context.geoFacts.seismicZone})`);
    } else {
      score -= 10;
    }
  }

  if (disasterType === 'tsunami') {
    const d = context.geoFacts?.distanceToCoastKm;
    if (d != null && d <= 10) {
      score += 30;
      signals.push('Very close to the coastline');
    } else if (d != null && d > 50) {
      score -= 50;
      signals.push('Far inland — physically implausible for tsunami');
    }
  }

  if (context.historical?.similarityScore) {
    score += context.historical.similarityScore / 5;
    signals.push(`Historical pattern similarity: ${context.historical.similarityScore}/100`);
  }

  if (context.news?.articleCount) {
    score += Math.min(context.news.articleCount * 8, 16);
    signals.push(`${context.news.articleCount} corroborating news article(s)`);
  }

  const probability = clamp(Math.round(score), 0, 100);
  const hasStrongContext = [context.weather, context.geoFacts, context.historical, context.news].filter(Boolean).length;
  const confidenceScore = clamp(30 + hasStrongContext * 15, 0, 100);

  const severity =
    probability >= 85 ? 'critical' : probability >= 65 ? 'high' : probability >= 45 ? 'medium' : probability >= 25 ? 'low' : 'very_low';

  return {
    isGenuine: probability >= 50,
    probability,
    confidenceScore,
    severity,
    reasoning: `Rule-based estimate (no GEMINI_API_KEY configured): ${signals.join('; ') || 'insufficient corroborating data available'}.`,
    recommendedResponse:
      probability >= 65
        ? 'Dispatch verification / rescue resources toward the reported location.'
        : 'Insufficient corroboration — flag for human or field review before acting.',
    keySignals: signals,
    dataSourcesUsed: Object.keys(context).filter((k) => context[k]),
    modelVersion: 'mock-heuristic-v1',
  };
}
