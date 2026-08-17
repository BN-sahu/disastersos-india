# DisasterSOS India — System Architecture

## 1. Overview

DisasterSOS India is a two-sided platform: a **Citizen App** for reporting and surviving disasters, and a **Government Ops Dashboard** for validating and coordinating the response. Every citizen report passes through an **AI Verification Engine** before it is treated as confirmed — the goal is to compress the time between "someone is in danger" and "a resource is moving toward them," while filtering out noise so real emergencies are never buried under false ones.

See `docs/diagrams/system-architecture.mermaid` for the component diagram and `docs/diagrams/sos-verification-sequence.mermaid` for the verification pipeline.

**Design principle that shapes everything below:** hard physical/geographic facts (distance to coast, seismic zone, recent rainfall) are enforced as *deterministic code*, not left to the language model's judgment. Gemini reasons over the ambiguous, unstructured parts (does this description sound consistent with a genuine event? what does the news coverage suggest?). The two are combined by a **Decision Engine** that can only make the AI's verdict *more conservative*, never less — it will cap an implausible probability down, but it will never inflate a cautious one up. This keeps the highest-stakes judgment auditable and hard to fool with a convincing-sounding but geographically impossible report.

## 2. Component Breakdown

| Layer | Responsibility |
|---|---|
| Citizen App (Next.js) | SOS submission, live status, safe-route guidance, alerts |
| Government Dashboard (Next.js) | Live map, verification queue, shelter/rescue-team management, analytics |
| API Layer (Express) | Auth, CRUD for SOS/shelters/admin, orchestration entry points |
| Verification Orchestrator | Gathers weather/news/historical/geo context in parallel, calls Gemini, applies the Decision Engine, persists an auditable result |
| Decision Engine | Deterministic guardrails per disaster type (see `ai-verification-engine.md`) |
| Data Layer | PostgreSQL + PostGIS (source of truth), Redis (cache/rate-limit/OTP), object storage (citizen media via signed URLs) |

## 3. Citizen Workflow

1. Open app → see current location, nearby alerts, weather, and a single prominent **Send SOS** action.
2. Choose disaster type, optionally attach photo/video/voice + description. GPS lat/lng, timestamp, and device info are attached automatically.
3. Submit → report is stored immediately (status `pending`) so the citizen gets instant acknowledgement, *then* verification runs.
4. Within seconds, the citizen sees the AI's probability/severity/confidence, a plain-language explanation, and — if verified — the nearest appropriate safe destination with a route that avoids known hazard zones.
5. Citizen continues to receive live updates (government instructions, rescue ETA, shelter status) for the life of the incident.

## 4. Government Workflow

1. District/state officer logs in (role-scoped: `district_officer`, `state_admin`, `super_admin`).
2. Dashboard shows a live map of active SOS reports color-coded by severity, a verification queue (anything the AI marked `verifying`, i.e. ambiguous or low-confidence — these need a human), and relief-camp/shelter occupancy.
3. Officer can override an AI verdict, but every override requires a reason and is written to `audit_logs` — this is a life-safety system, so every human decision that changes a citizen-facing status must be traceable.
4. Officer dispatches/reassigns rescue teams and updates shelter capacity as the situation evolves.

## 5. Authentication Flow

- **Phone OTP** is the primary citizen login (see `backend/src/routes/auth.routes.js`). In this reference implementation the OTP is generated and logged server-side only in non-production environments — wiring a real SMS gateway (e.g. MSG91, Twilio) is a deployment step, and **note for India specifically**: sending transactional SMS legally requires the sender to be registered on TRAI's DLT platform, which is a business/compliance step separate from the code.
- **Google Login** — the route is stubbed to verify a Firebase ID token server-side via the Firebase Admin SDK; wiring this needs a real Firebase project.
- **Guest SOS** — issues a short-lived, limited-scope JWT so someone in danger is never blocked by a signup flow.
- **Aadhaar** — the spec calls for Aadhaar/Phone OTP login. Aadhaar-based authentication (e-KYC) is legally restricted in India to entities licensed by UIDAI as an AUA/KUA (Authentication User Agency / KYC User Agency); a general-purpose app cannot simply collect and verify Aadhaar numbers itself. The compliant patterns are (a) partnering with a licensed AUA, or (b) using DigiLocker-based identity verification. Either way, **raw Aadhaar numbers should never be stored** — only a tokenized reference (`users.aadhaar_ref`), consistent with UIDAI's Aadhaar Data Vault requirement. This implementation ships Phone OTP + Google + Guest now, with the `aadhaar_ref` column reserved and the integration point documented, rather than building a non-compliant mock.
- **Government accounts** are provisioned by admins (seeded/created directly, not self-registered), authenticated with email + password (bcrypt-hashed) and issued a JWT carrying `role` and `district`/`state` claims used for row-level scoping.
- All tokens are short-lived JWTs (`JWT_EXPIRES_IN`); refresh-token rotation is noted as a roadmap item in `operations.md`.

## 6. Folder Structure

```
disastersos-india/
├── README.md
├── docker-compose.yml
├── docs/
│   ├── architecture.md
│   ├── api-design.md
│   ├── ai-verification-engine.md
│   ├── operations.md
│   └── diagrams/
│       ├── system-architecture.mermaid
│       └── sos-verification-sequence.mermaid
├── database/
│   ├── schema.sql
│   └── seed_sample_data.sql
├── backend/
│   ├── package.json / .env.example / Dockerfile
│   └── src/
│       ├── index.js
│       ├── config/index.js          # env + Postgres pool
│       ├── middleware/index.js      # auth, error handling, rate limiting
│       ├── utils/index.js           # geo math, logger
│       ├── services/
│       │   ├── gemini.service.js         # prompt engineering + Gemini call + mock fallback
│       │   ├── weather.service.js
│       │   ├── news.service.js
│       │   ├── maps.service.js           # geocoding/directions + geo-fact approximations
│       │   ├── historicalDisaster.service.js
│       │   ├── decisionEngine.service.js # deterministic guardrails
│       │   └── verification.service.js   # orchestrator
│       └── routes/
│           ├── auth.routes.js
│           ├── sos.routes.js
│           ├── shelters.routes.js
│           └── admin.routes.js
└── frontend/
    ├── package.json / next.config.js / tailwind.config.js / Dockerfile
    ├── lib/{api.js, i18n.js}
    ├── components/{MapView.jsx, StatCard.jsx, Navbar.jsx}
    └── app/
        ├── layout.jsx, globals.css, page.jsx
        ├── sos/new/page.jsx, sos/[id]/page.jsx
        └── gov/login/page.jsx, gov/dashboard/page.jsx
```

## 7. Technology Stack (as implemented)

| Concern | Choice | Notes |
|---|---|---|
| Frontend | Next.js (App Router) + Tailwind CSS | Leaflet/OpenStreetMap for maps by default (zero-config); swap to Google Maps JS API by supplying a browser-restricted key — see `operations.md` |
| Backend | Node.js 20 + Express, ESM | |
| Database | PostgreSQL + PostGIS | Spatial queries (nearest shelter, historical disaster radius search) |
| AI | Google Gemini API | JSON-mode structured output; every service has a deterministic mock fallback so the app runs with zero API keys for dev/demo |
| Auth | JWT + bcrypt | Firebase Admin SDK integration point stubbed for Google login |
| Maps/Geo | Google Maps API (Geocoding, Directions, Places) | Falls back to haversine-distance sorting when no key is configured |
| Weather | OpenWeather / Open-Meteo | IMD does not expose a simple public developer API (its public-facing products are bulletins/the Mausam portal) — treat IMD as the *authoritative* source to poll/scrape bulletins from, and OpenWeather/Open-Meteo as the *queryable* data layer |
| News | NewsAPI, scoped to Indian sources | |
| Seismic | National Center for Seismology, USGS | Neither publishes a simple keyless JSON API for India specifically; USGS's global feed is genuinely open and is used as a supplementary check |
| Ocean/Cyclone | INCOIS | Primarily bulletin-based; integrate as a scheduled scrape/ingest job, not a live request-time API call |
