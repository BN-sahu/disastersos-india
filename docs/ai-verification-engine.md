# AI Disaster Verification Engine

This is the module the rest of the platform exists to serve: every SOS report is assessed for genuineness before it drives a real-world response. It combines **Google Gemini** (reasoning over unstructured, multi-source evidence) with a **deterministic Decision Engine** (hard physical/geographic constraints written as code). Implementation: `backend/src/services/gemini.service.js` + `decisionEngine.service.js` + `verification.service.js`.

## Why hybrid, not "just ask the model"

An LLM is good at synthesizing a citizen's free-text description, a couple of news snippets, and a historical pattern into a calibrated narrative judgment. It is not the place to encode "a tsunami cannot physically occur 300km inland" — that's a fact, not a judgment call, and should never depend on how convincingly a report is written. So the pipeline is:

1. **Gather context** (weather, news, historical similarity, geo facts) in parallel.
2. **Gemini produces a first verdict** reasoning over all of it.
3. **The Decision Engine can only tighten the verdict**, never loosen it — it applies per-disaster-type hard constraints that cap probability/severity when the geography or physics don't support the report, regardless of how the model scored it.
4. **Confidence and probability are tracked as separate axes** (see below) so "not enough evidence either way" is never silently collapsed into "genuine" or "fake."

## Output schema (every verdict)

```json
{
  "isGenuine": true,
  "probability": 97,
  "confidenceScore": 88,
  "severity": "high",
  "reasoning": "Plain-language explanation citing which sources drove the verdict.",
  "recommendedResponse": "What should happen next, in operational terms.",
  "keySignals": ["IMD heavy-rainfall alert active for district", "2 corroborating news reports", "..."],
  "dataSourcesUsed": ["weather", "news", "historical_pattern"]
}
```

**Probability vs. confidence — they answer different questions.** Probability is "how likely is this genuine, given the evidence?" Confidence is "how much reliable evidence did we actually have?" A remote village at night with no news coverage yet and thin historical data can legitimately produce *high probability, low confidence* — the report is plausible, but there's little to corroborate it either way. The correct operational response to that combination is **dispatch a field check**, not auto-approve or auto-reject. This is why `verification.service.js` routes anything with `confidenceScore < 50` to `verifying` (human/field review) regardless of the probability score.

## Gemini prompt engineering strategy

**System prompt** (fixed, sets the model's role and calibration rules):

> You are an expert disaster verification analyst for India's national emergency response system. Assess whether a citizen-submitted SOS report describes a genuine disaster, using only the evidence provided. Be calibrated and conservative: do not treat a report as genuine just because it reads as urgent or plausible — require corroborating evidence. Do not treat a report as fake just because evidence is thin — reflect that as a *low confidenceScore*, not a low probability. Physical/geographic implausibility should sharply lower probability regardless of how the narrative reads. Respond only with valid JSON matching the given schema — no prose outside the JSON.

**User prompt** is built per disaster type from a template (`DISASTER_CONTEXT_FIELDS` in `gemini.service.js`) that includes only the context relevant to that type, e.g.:

<details>
<summary>Example — Flood</summary>

```
DISASTER TYPE: Flood
CITIZEN REPORT:
- Description: "Water entering ground floor, still rising"
- Location: Velachery, Chennai, Tamil Nadu (12.9791, 80.2183)
- Reported at: 2026-08-14T09:12:00+05:30
- Media attached: 2 file(s)

WEATHER CONTEXT (last 72 hours):
- Total rainfall: 187mm
- Current conditions: heavy rain, high humidity
- Nearest IMD-style alert level for district: Orange

PROXIMITY:
- Distance to nearest major water body: 1.2 km
- Known low-lying / flood-prone area: yes

NEWS CONTEXT:
- 2 articles found: district administration flood alert issued; waterlogging reported on arterial roads

HISTORICAL PATTERN (same district, floods, last 10 years):
- 4 recorded events, most recent 2023. Historical similarity score: 91/100

TASK: Return JSON per the schema.
```

Expected verdict shape: `probability` ~95-97, `severity` "high", `reasoning` citing rainfall + news + historical pattern together — matching the "97% probability of genuine flood" example from the original spec.
</details>

<details>
<summary>Example — Earthquake</summary>

```
DISASTER TYPE: Earthquake
CITIZEN REPORT:
- Description: "Felt strong shaking for ~20 seconds, items fell off shelves"
- Location: Bhuj, Gujarat (23.2420, 69.6669)
- Reported at: 2026-08-14T14:03:00+05:30

SEISMIC CONTEXT:
- Confirmed event: magnitude 5.2, epicenter 18km from reported location
- Region seismic zone (BIS classification, approximate): Zone V (high)
- Multiple independent reports from the same area in the last 10 minutes: yes

NEWS CONTEXT:
- 1 article found, citing NCS confirmation

TASK: Return JSON per the schema.
```

Expected verdict shape: `probability` ~96, matching the spec's own worked example ("Location is 18km from recorded epicenter, magnitude 5.2 confirmed, multiple users reported shaking").
</details>

Only the fields relevant to each disaster type are included, which keeps prompts focused and keeps the model from over-weighting irrelevant context. `gemini.service.js` implements this mapping for all nine types (earthquake, flood, heavy_rain, cyclone, tsunami, landslide, fire, building_collapse, other).

## Per-disaster-type checklist (what feeds the prompt + what the Decision Engine hard-checks)

| Type | Gemini reasons over | Decision Engine hard-caps when |
|---|---|---|
| Earthquake | NCS/USGS confirmation, seismic zone, historical pattern, news, multi-user corroboration | No confirmed event **and** location is far from any known high-seismicity zone |
| Flood | 72h rainfall, river/water-body proximity, low-lying flag, news, historical pattern | Low recent rainfall **and** far from any water body |
| Heavy Rain | Rainfall records, radar/current conditions, IMD-style alert level | — (lower-stakes type; mostly weather-driven) |
| Cyclone | Active IMD-style cyclone tracking, Bay of Bengal / Arabian Sea position, wind speed, news | No active tracked system for the region and season |
| Tsunami | Confirmed offshore/undersea seismic event, coastal distance, ocean conditions | **Location >50km from the coast** — capped near-zero regardless of narrative |
| Landslide | Rainfall, region (Western/Eastern Ghats, Himalayas, Northeast hill states), historical pattern | Region is not a known landslide-prone terrain classification |
| Fire | Weather (heat/dryness/wind), news, (thermal satellite data noted as a production enhancement) | — |
| Building Collapse | Recent seismic/heavy-rain activity in area, news, citizen media presence | — (kept conservative; always routes ambiguous cases to human review since consequences of a miss are severe) |

## Severity levels

`very_low → low → medium → high → critical → extreme`. Approximate criteria used in `decisionEngine.service.js`:

- **Very Low / Low** — single uncorroborated report, weak historical precedent, low probability or low confidence.
- **Medium** — plausible and somewhat corroborated, but no active government alert for the area.
- **High** — multiple corroborating sources (weather + news, or weather + historical pattern).
- **Critical** — high probability **and** high confidence, with an active alert-equivalent condition (e.g. confirmed seismic event, IMD-style red/orange alert, active tracked cyclone).
- **Extreme** — critical criteria met **and** multiple independent citizen reports cluster in the same area within a short window (see clustering, below).

## Historical Similarity Score

`historicalDisaster.service.js` queries `historical_disasters` via PostGIS `ST_DWithin` for the same `disaster_type` within a configurable radius (default 50km) over the last 10 years, then scores similarity as a function of: event count, recency (more recent = weighted higher), and severity of past events. This is a simple, explainable heuristic by design — swap in a learned/embedding-based similarity model later without changing the interface.

## Duplicate & Multi-User Incident Clustering

Reports near each other in space and time are very likely the *same* incident, not independent corroboration or independent noise. The implementation deliberately **clusters for display, and does not silently alter any individual report's status** — `GET /admin/clusters` groups active reports within ~1km / ~60 minutes for the government map (so responders see "12 reports, 1 incident" instead of 12 separate cards), but each citizen's own report keeps its own verification result. Auto-downgrading a report because it resembles others is a fairness risk (a second, genuinely distinct victim near a real incident could be wrongly suppressed) — clustering is a display/prioritization aid, not a rejection mechanism.

## Fake-SOS Detection — deliberately conservative

Reducing false reports matters (they consume scarce rescue capacity during real emergencies), but the cost of a false *negative* — ignoring a genuine one — is categorically worse. The implementation reflects that asymmetry:

- `users.trust_score` exists as a column for future use (e.g. weighting how much a report needs corroboration before triage) but **is not wired into any automatic suppression logic** in this reference implementation. It must never, on its own, prevent a report from being reviewed.
- Any AI verdict of `verified_fake` still leaves the report visible and reachable by a government officer — nothing is silently discarded.
- The primary lever against abuse (mass fake submissions, bots) is rate limiting + optional CAPTCHA at the API edge (see `operations.md`), not penalizing individual accounts based on an AI judgment call.
- Any status change with real-world consequence (closing a case as fake, deprioritizing) that originates from a human override is written to `audit_logs` with a mandatory reason, and should have a citizen-facing appeal path in production.
