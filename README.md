# DisasterSOS India

AI-verified disaster emergency response for India. Citizens report; the platform checks the report against live weather, news, historical patterns, and geography before treating it as confirmed; verified emergencies get routed to the nearest safe point while government responders coordinate from a live ops dashboard.

> **Status: reference implementation / strong starting point, not a finished production system.** This was built from a comprehensive 20-part specification and enhanced with a v0.2.0 enhancement pass adding real-time Socket.IO ↔ React state bridge, Mapbox GL map, Redis infrastructure, comprehensive demo seed data, and mobile-responsive UI. Core flows are real and run end-to-end; some pieces are intentionally scaffolded. See the checklist below.
>
> **Independent project — not an official Government of India application.** In a real life-threatening emergency, call **112**.

## Quick start

```bash
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
docker-compose up --build
```

- Frontend: http://localhost:3000
- Backend: http://localhost:4000/health
- Redis: redis://localhost:6379 (auto-started by docker-compose)
- Every external integration (Gemini, weather, news, maps, Mapbox) has a deterministic mock/fallback, so this runs and is fully demoable with **zero API keys**. Add keys to `backend/.env` as you get them.

**Optional API keys** (add to `backend/.env`):
```bash
GEMINI_API_KEY=        # AI analysis & assistant (mock fallback without)
MAPBOX_TOKEN=          # Live ops map (Leaflet/OSM fallback without)
REDIS_URL=redis://localhost:6379  # Caching & Socket.IO scaling (runs without)
```

**Demo login** (from seed data — `database/seed_ops_demo.sql`):
- Phone: `9876500001`, Password: `demo123` → Super Admin
- Phone: `9876500004`, Password: `demo123` → Field Responder

To create a government account for `/gov/login`, insert one directly (see `database/schema.sql`'s `admin_users` table) with a bcrypt-hashed password — there's no self-registration by design.

## Documentation

| Doc | Covers |
|---|---|
| [`docs/architecture.md`](docs/architecture.md) | System overview, component breakdown, citizen & government workflows, auth flow, folder structure |
| [`docs/api-design.md`](docs/api-design.md) | Full REST API reference |
| [`docs/ai-verification-engine.md`](docs/ai-verification-engine.md) | Gemini prompt engineering strategy, per-disaster-type checklists, the hybrid rule+AI decision logic, severity levels, historical similarity, fake-SOS detection |
| [`docs/operations.md`](docs/operations.md) | Deployment guide, security (incl. DPDP Act 2023/2025 Rules, Aadhaar/UIDAI, TRAI DLT), scalability |
| [`docs/diagrams/`](docs/diagrams) | System architecture + verification-sequence diagrams (Mermaid) |

## What's implemented vs. roadmap

Mapped against the original spec's 20 requested deliverables:

| # | Deliverable | Status |
|---|---|---|
| 1 | System architecture diagram | ✅ Done — `docs/diagrams/system-architecture.mermaid` |
| 2 | Database schema | ✅ Done — `database/schema.sql`, 9 tables, PostGIS, indexed |
| 3 | API design | ✅ Done — `docs/api-design.md` |
| 4 | Authentication flow | ✅ Phone OTP + guest + admin login working; Google login stubbed (needs a real Firebase project); Aadhaar deliberately not mock-implemented — see below |
| 5 | Citizen workflow | ✅ Done — SOS submission → live verdict → safe route, working end-to-end |
| 6 | Government workflow | ✅ Core done — live map, stats, recent reports, status override with audit trail. Charts/trends beyond the basics are roadmap |
| 7 | AI verification workflow | ✅ Done — `docs/ai-verification-engine.md` + `verification.service.js` |
| 8 | Gemini prompt engineering strategy | ✅ Done — real prompt templates per disaster type, JSON-mode, worked examples |
| 9 | Folder structure | ✅ Done — see `docs/architecture.md` |
| 10 | Backend implementation | ✅ Working (18 files, syntax-checked) — see scope notes below |
| 11 | Frontend implementation | ✅ Working (25+ files) — enhanced with Mapbox GL map, toast notifications, loading skeletons, mobile-responsive sidebar, settings page |
| 12 | Google Maps / Mapbox integration | ✅ Enhanced — `MapboxMap.jsx` with dark theme, real-time markers, disaster zones. Leaflet/OSM zero-config fallback |
| 13 | Disaster verification algorithms | ✅ Done — `decisionEngine.service.js` hard-constraints + Gemini reasoning |
| 14 | Historical disaster analysis module | ✅ Working with **illustrative seed data** (real, well-known events) — not a complete authoritative record; production needs NDMA/state data ingestion |
| 15 | News and weather integration | ✅ Done — NewsAPI + OpenWeather/Open-Meteo, real calls with mock fallback |
| 16 | Safe route recommendation engine | ⚠️ Partial — nearest-shelter ranking works now; hazard-avoiding turn-by-turn routing needs a Google Directions key (straight-line fallback otherwise) |
| 17 | Admin analytics dashboard | ✅ Core stats/heatmap/clustering working; deeper trend charts are roadmap |
| 18 | Deployment guide | ✅ Done — `docs/operations.md` + `docker-compose.yml` + Dockerfiles |
| 19 | Security best practices | ✅ Done — `docs/operations.md`, incl. India-specific compliance notes |
| 20 | Scalability recommendations | ✅ Done — `docs/operations.md` |
| — | Real-time Socket.IO ↔ React bridge | ✅ Added v0.2.0 — socket events update React state directly, toast notifications |
| — | Redis infrastructure | ✅ Added v0.2.0 — Socket.IO adapter, presence tracking, caching |
| — | Mapbox GL live operations map | ✅ Added v0.2.0 — layer toggles, severity filters, incident detail panel |
| — | Comprehensive demo seed data | ✅ Added v0.2.0 — 8 users, 18 incidents, 8 teams, 16 resources, 10 requests, 8 alerts |
| — | Mobile-responsive UI | ✅ Added v0.2.0 — slide-over sidebar, responsive layouts |

**Deliberately not mock-implemented:** Aadhaar-based login. Aadhaar authentication is legally restricted in India to UIDAI-licensed AUA/KUA entities — a generic app can't just collect and verify Aadhaar numbers. Phone OTP + Google + Guest cover login today; the `users.aadhaar_ref` column and integration point are reserved for a real DigiLocker/licensed-AUA integration. See `docs/architecture.md` §5.

**Not built this pass:** automated test suite · CI pipeline · Kubernetes manifests · full 10-language i18n (pattern + 2 starter languages are in place, `frontend/lib/i18n.js`) · offline SOS queue with background sync · real cloud-storage upload wiring (the schema/API expect signed URLs; nothing uploads binary media yet) · production-grade GIS datasets for coastline/rivers/fault zones (this build uses reasonable point-based approximations, flagged in code comments) · refresh-token rotation.

## Folder structure

```
disastersos-india/
├── docs/            # architecture, API, AI engine, operations
├── database/        # PostgreSQL + PostGIS schema, migrations, seed data
├── backend/         # Node.js / Express API + Socket.IO + Redis
└── frontend/        # Next.js citizen + government emergency ops dashboard
```

## v0.2.0 Enhancement Summary

See [`ENHANCEMENT_PLAN.md`](ENHANCEMENT_PLAN.md) for the full changelog. Key additions:

- **Mapbox GL Live Map** with real-time incident/team/shelter markers and disaster zone overlay
- **Socket.IO → React state bridge** — socket events directly update UI state + toast notifications
- **Redis** service for Socket.IO horizontal scaling, presence tracking, and caching
- **Mobile-responsive sidebar** with slide-over drawer
- **Loading skeletons** on all list pages
- **Settings page** with WebSocket status, notification preferences
- **Error boundary** for resilient rendering
- **Comprehensive seed data** simulating an active Cyclone Emergency in Chennai
