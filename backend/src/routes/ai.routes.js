import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/index.js';
import { requireAuth, requireRole, aiRateLimiter, RESPONDER_ROLES } from '../middleware/index.js';
import { config } from '../config/index.js';
import { logger, clamp } from '../utils/index.js';
import { broadcastAISummaryUpdate } from '../sockets/index.js';

const router = Router();
router.use(aiRateLimiter);

const SYSTEM_PROMPTS = {
  analyze: `You are an expert disaster analyst. Analyze the provided incident report and return JSON with: { classification: string, severity: "low"|"medium"|"high"|"critical"|"extreme", confidence: number(0-100), summary: string, keyFindings: string[], recommendations: string[], estimatedAffected: number, urgencyLevel: string }`,
  classify: `You are a disaster severity classifier. Given a description, return JSON: { severity: "low"|"medium"|"high"|"critical"|"extreme", confidence: number(0-100), reasoning: string }`,
  summarize: `You are a disaster operations analyst. Provide a comprehensive situation summary. Return JSON: { overallStatus: string, criticalIssues: string[], areasOfConcern: string[], resourceGaps: string[], deployedTeams: string[], recommendations: string[], riskLevel: string, updatedAt: string }`,
  prioritize: `You are an emergency request prioritization expert. Rank the requests by urgency. Return JSON: { prioritizedRequests: [{ id: string, rank: number, reasoning: string, suggestedPriority: string }] }`,
  duplicates: `You are a duplicate incident detector. Compare the new incident against existing ones. Return JSON: { isDuplicate: boolean, duplicateOf: string|null, confidence: number(0-100), reasoning: string }`,
  assistant: `You are an AI emergency response assistant for authorized responders in India's disaster management system. Provide concise, actionable advice. Always note that your responses are AI-generated and critical decisions should be confirmed by human operators. Use Indian context (NDRF, SDRF, IMD, state disaster authorities).`,
};

async function callGemini(systemPrompt, userPrompt, analysisType, meta = {}) {
  const startTime = Date.now();

  if (!config.geminiApiKey) {
    return { _mock: true, message: 'GEMINI_API_KEY not configured. Using mock response.', analysisType };
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`Gemini API responded ${res.status}`);
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini response had no text content');

    const result = JSON.parse(text);
    const latencyMs = Date.now() - startTime;

    // Audit log
    await query(
      `INSERT INTO ai_analysis_log (analysis_type, input_summary, output_summary, full_output, model_used, latency_ms, requested_by, incident_id, disaster_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [analysisType, userPrompt.substring(0, 200), JSON.stringify(result).substring(0, 500),
       JSON.stringify(result), config.geminiModel, latencyMs,
       meta.userId || null, meta.incidentId || null, meta.disasterId || null]
    );

    return { ...result, _source: 'gemini', _model: config.geminiModel, _latencyMs: latencyMs };
  } catch (err) {
    logger.warn(`AI ${analysisType} failed:`, err.message);
    return getMockResponse(analysisType, userPrompt);
  }
}

function getMockResponse(type, prompt) {
  const responses = {
    analyze: {
      _mock: true, classification: 'flood_zone', severity: 'high', confidence: 72,
      summary: 'AI analysis unavailable (GEMINI_API_KEY not set). Based on description keywords, this appears to be a flood-related incident requiring immediate attention.',
      keyFindings: ['Flooding reported', 'Multiple people affected', 'Infrastructure at risk'],
      recommendations: ['Deploy rescue boats', 'Establish evacuation corridor', 'Alert nearby shelters'],
      estimatedAffected: 100, urgencyLevel: 'high',
    },
    classify: { _mock: true, severity: 'high', confidence: 65, reasoning: 'Mock classification — configure GEMINI_API_KEY for real AI analysis.' },
    summarize: {
      _mock: true, overallStatus: 'Active emergency situation requiring coordinated response.',
      criticalIssues: ['Building collapse with trapped persons', 'Medical facility flooding', 'Gas leak at industrial area'],
      areasOfConcern: ['Velachery', 'T. Nagar', 'Adyar', 'Tambaram', 'Guindy'],
      resourceGaps: ['Rescue boats critically low', 'Diesel fuel shortage', 'Life jackets depleted'],
      deployedTeams: ['NDRF Alpha — T. Nagar', 'NDRF Bravo — Adyar', 'SDRF Unit 3 — Tambaram'],
      recommendations: ['Request additional boats from Kanchipuram', 'Prioritize fuel for hospital generators', 'Activate volunteer corps for shelter management'],
      riskLevel: 'CRITICAL', updatedAt: new Date().toISOString(),
    },
    prioritize: { _mock: true, prioritizedRequests: [{ id: 'mock', rank: 1, reasoning: 'Mock prioritization', suggestedPriority: 'critical' }] },
    duplicates: { _mock: true, isDuplicate: false, duplicateOf: null, confidence: 0, reasoning: 'Mock duplicate check — configure GEMINI_API_KEY.' },
    assistant: { _mock: true, response: 'AI Assistant is running in mock mode (GEMINI_API_KEY not set). In production, I can help with incident analysis, resource recommendations, and response planning.', isAIGenerated: true },
  };
  return responses[type] || { _mock: true, message: 'Mock response' };
}

// POST /api/ai/analyze-incident
router.post('/analyze-incident', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { incident_id, text, description } = req.body;
    let incidentText = text || description;

    if (incident_id) {
      const { rows } = await query('SELECT * FROM incidents WHERE id = $1', [incident_id]);
      if (rows[0]) incidentText = `Title: ${rows[0].title}\nDescription: ${rows[0].description}\nType: ${rows[0].type}\nSeverity: ${rows[0].severity}\nAffected: ${rows[0].affected_count}\nLocation: ${rows[0].address}`;
    }

    if (!incidentText) return res.status(400).json({ error: 'Provide incident_id, text, or description' });

    const result = await callGemini(SYSTEM_PROMPTS.analyze, incidentText, 'incident_analysis', { userId: req.user.id, incidentId: incident_id });

    // Store analysis on the incident if available
    if (incident_id && !result._mock) {
      await query('UPDATE incidents SET ai_analysis = $1, ai_severity = $2, ai_classification = $3, is_ai_analyzed = true WHERE id = $4',
        [JSON.stringify(result), result.severity, result.classification, incident_id]);
    }

    res.json({ analysis: result, label: 'AI-Assisted Analysis', requiresHumanConfirmation: true });
  } catch (err) { next(err); }
});

// POST /api/ai/classify-severity
router.post('/classify-severity', async (req, res, next) => {
  try {
    const { description } = req.body;
    if (!description) return res.status(400).json({ error: 'description is required' });
    const result = await callGemini(SYSTEM_PROMPTS.classify, description, 'severity_classification', { userId: req.user?.id });
    res.json({ classification: result, label: 'AI-Assisted Analysis' });
  } catch (err) { next(err); }
});

// POST /api/ai/summarize — situation summary
router.post('/summarize', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { disaster_id } = req.body;

    // Gather current situation data
    const [incidents, requests, resources, teams, shelters] = await Promise.all([
      query(`SELECT title, type, severity, status, affected_count, address FROM incidents WHERE disaster_id = $1 AND NOT is_deleted ORDER BY priority_score DESC LIMIT 20`, [disaster_id]),
      query(`SELECT title, type, priority, status, people_affected FROM emergency_requests WHERE disaster_id = $1 ORDER BY priority_score DESC LIMIT 15`, [disaster_id]),
      query(`SELECT name, category, available, quantity, status FROM resources ORDER BY CASE status WHEN 'depleted' THEN 0 WHEN 'critical' THEN 1 ELSE 2 END LIMIT 20`),
      query(`SELECT name, team_type, status, current_mission FROM rescue_teams ORDER BY status LIMIT 15`),
      query(`SELECT name, capacity, current_occupancy FROM shelters WHERE status = 'active' LIMIT 10`),
    ]);

    const situationText = `CURRENT SITUATION DATA:
INCIDENTS (${incidents.rows.length}): ${JSON.stringify(incidents.rows)}
EMERGENCY REQUESTS (${requests.rows.length}): ${JSON.stringify(requests.rows)}
RESOURCES: ${JSON.stringify(resources.rows)}
TEAMS: ${JSON.stringify(teams.rows)}
SHELTERS: ${JSON.stringify(shelters.rows)}
Generate a comprehensive operational summary for the command center.`;

    const result = await callGemini(SYSTEM_PROMPTS.summarize, situationText, 'situation_summary', { userId: req.user.id, disasterId: disaster_id });

    // Broadcast via WebSocket
    const io = req.app.get('io');
    if (io) broadcastAISummaryUpdate(io, result);

    res.json({ summary: result, label: 'AI-Assisted Situation Summary', generatedAt: new Date().toISOString() });
  } catch (err) { next(err); }
});

// POST /api/ai/prioritize-requests
router.post('/prioritize-requests', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { request_ids, disaster_id } = req.body;
    let requestData;
    if (request_ids?.length) {
      requestData = await query('SELECT * FROM emergency_requests WHERE id = ANY($1)', [request_ids]);
    } else if (disaster_id) {
      requestData = await query('SELECT * FROM emergency_requests WHERE disaster_id = $1 AND status IN (\'open\',\'assigned\') ORDER BY priority_score DESC LIMIT 20', [disaster_id]);
    } else {
      return res.status(400).json({ error: 'Provide request_ids or disaster_id' });
    }

    const result = await callGemini(SYSTEM_PROMPTS.prioritize, JSON.stringify(requestData.rows), 'request_prioritization', { userId: req.user.id });
    res.json({ prioritization: result, label: 'AI-Assisted Prioritization', requiresHumanConfirmation: true });
  } catch (err) { next(err); }
});

// POST /api/ai/detect-duplicates
router.post('/detect-duplicates', async (req, res, next) => {
  try {
    const { incident_id } = req.body;
    if (!incident_id) return res.status(400).json({ error: 'incident_id is required' });

    const incident = await query('SELECT * FROM incidents WHERE id = $1', [incident_id]);
    if (!incident.rows[0]) return res.status(404).json({ error: 'Incident not found' });

    const similar = await query(
      `SELECT * FROM incidents WHERE id != $1 AND NOT is_deleted AND type = $2
       AND created_at > now() - interval '24 hours'
       AND ST_DWithin(location, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography, 5000)
       LIMIT 10`,
      [incident_id, incident.rows[0].type, incident.rows[0].longitude, incident.rows[0].latitude]
    );

    const prompt = `NEW INCIDENT: ${JSON.stringify(incident.rows[0])}\nEXISTING INCIDENTS (within 5km, same type, last 24h): ${JSON.stringify(similar.rows)}`;
    const result = await callGemini(SYSTEM_PROMPTS.duplicates, prompt, 'duplicate_detection', { userId: req.user?.id, incidentId: incident_id });
    res.json({ duplicateCheck: result, label: 'AI-Assisted Analysis' });
  } catch (err) { next(err); }
});

// POST /api/ai/assistant — chat with AI assistant
router.post('/assistant', requireRole(...RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { message, context } = req.body;
    if (!message) return res.status(400).json({ error: 'message is required' });

    // Build context from current situation
    let fullPrompt = message;
    if (context?.disaster_id) {
      const stats = await query('SELECT COUNT(*) as total FROM incidents WHERE disaster_id = $1 AND NOT is_deleted', [context.disaster_id]);
      fullPrompt = `[Context: Active disaster with ${stats.rows[0].total} incidents] ${message}`;
    }

    const result = await callGemini(SYSTEM_PROMPTS.assistant, fullPrompt, 'assistant_chat', { userId: req.user.id });

    res.json({
      response: result._mock ? result.response : (result.response || result.answer || JSON.stringify(result)),
      isAIGenerated: true,
      label: 'AI-Assisted Response',
      disclaimer: 'This is AI-generated content. Critical decisions should be confirmed by human operators.',
    });
  } catch (err) { next(err); }
});

export default router;
