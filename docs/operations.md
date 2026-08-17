# Deployment, Security & Scalability

## Deployment

**Local development:** `docker-compose up` starts PostgreSQL+PostGIS (auto-initialized from `database/schema.sql` and `seed_sample_data.sql`), the backend on `:4000`, and the frontend on `:3000`. Copy `.env.example` → `.env` in `backend/` and `.env.local.example` → `.env.local` in `frontend/` first. Every external integration (Gemini, weather, news, maps) has a mock fallback, so the full stack runs and is demoable with **zero API keys**; add keys incrementally as you get them.

**Production suggestions:**
- Frontend → Vercel, or containerized behind a CDN.
- Backend → Cloud Run / a small GKE deployment / ECS — stateless, so it scales horizontally trivially.
- Database → managed Postgres with PostGIS enabled (Cloud SQL, RDS).
- Cache/rate-limit/OTP store → managed Redis (Memorystore/ElastiCache).
- Citizen media (photo/video/voice) → uploaded directly to object storage (S3/GCS) via short-lived signed URLs; only the resulting URL is ever sent to the API. Don't proxy large binary uploads through the app server.
- Secrets → a secret manager (Google Secret Manager / AWS Secrets Manager), never committed `.env` files.
- CI/CD → lint + build + deploy on merge; run `npm audit`/Dependabot on a schedule.

## Security

**Data protection compliance (India).** As of 2026, India's data protection regime is live, not theoretical: the **Digital Personal Data Protection Rules, 2025** were notified by MeitY in November 2025 to operationalize the **DPDP Act, 2023**, with enforcement phased through 2026–2027 and penalties that can reach into the hundreds of crores for serious violations. A system that collects phone numbers, precise location, and citizen media is squarely a "data fiduciary" under this law. Practically, that means: a clear consent notice at the point of collection, data-minimization (don't collect more than the SOS flow needs), a defined retention/erasure policy, and a breach-notification process — these are product requirements, not just legal fine print, and should be designed in from the start rather than retrofitted.

**Aadhaar / PII specifics:**
- Never store a raw Aadhaar number. If Aadhaar-based verification is added, do it through a licensed AUA/KUA partner or DigiLocker, and store only a tokenized reference (`users.aadhaar_ref`), consistent with UIDAI's Aadhaar Data Vault requirement.
- Sending OTP SMS in India requires the sender to be registered on TRAI's DLT platform — a compliance/business step to complete alongside picking an SMS gateway.

**Application security:**
- HTTPS everywhere; `helmet` for security headers; strict CORS scoped to the known frontend origin.
- JWTs are short-lived; store only a hash of any refresh token (refresh-token rotation is a roadmap item — see below).
- RBAC on the government portal: `district_officer` / `state_admin` / `super_admin`, enforced server-side on every admin route, never trust a client-side role check.
- **Rate-limit SOS submission specifically** (per-IP and, once phone-verified, per-phone) — an emergency-report endpoint is an obvious abuse target, and abuse there has real cost (it crowds out genuine reports). Guest SOS should additionally sit behind a CAPTCHA or proof-of-work challenge.
- Validate and cap uploaded media size/type; scan for malware before anything citizen-uploaded is rendered to a government user.
- Every admin action that changes a citizen-facing status is written to `audit_logs` with the actor and a reason — this is the accountability trail for a system whose decisions affect emergency response.
- API keys for Gemini/Maps/Weather/News stay server-side only. If you add a client-side Google Maps JS key, restrict it by HTTP referrer and give it only Maps-display scope.
- Given this is critical infrastructure, put DDoS protection at the edge (Cloud Armor/Cloudflare) — both because it's attractive to attack and because *legitimate* traffic spikes hard during real disasters.

## Scalability

- **Decouple ingestion from verification.** This reference implementation calls the verification pipeline synchronously inside `POST /sos` for simplicity. At real scale, acknowledge the SOS instantly (sub-second — this matters enormously for a panicking user), push the job to a queue (Pub/Sub/SQS/Redis Streams), and push the verdict back over WebSocket/SSE/push notification when it's ready. The route/orchestrator boundary (`sos.routes.js` → `verification.service.js`) is already structured so this swap doesn't touch the AI/decision logic.
- **Cache what changes slowly.** Weather-per-district and shelter lists don't need to be refetched on every request; cache with a short TTL in Redis.
- **PostGIS spatial indexes (GiST)** on every `location` geography column — nearest-shelter and historical-radius queries depend on them.
- **Read replicas** for the government analytics dashboard so heavy reporting queries never contend with write-path SOS traffic.
- **Graceful degradation on third-party calls.** Every external service call (Gemini, weather, news, maps) has a timeout and a fallback (mock/heuristic) — one slow dependency should never block the whole verification pipeline. Availability matters more than polish during an actual event.
- **Autoscale with headroom, not just reactively.** Disaster traffic is spiky and correlated (many people in one district, at once), unlike typical gradual load growth — keep some pre-warmed capacity rather than relying purely on scale-up latency.
- **Consider that the disaster can also hit your infrastructure.** If a region's data center is affected by the same event you're tracking, a single-region deployment is a real risk. At minimum: documented backup/restore with an explicit RTO/RPO, and consider a lightweight static fallback page (emergency contact numbers, last-known shelter list) servable even if the main backend is degraded.
- **Partition for India-scale data volume** if/when `historical_disasters` and `sos_reports` grow very large — by state/region is a natural boundary that also matches how government users actually query the data.

## Roadmap (not built in this pass)

Automated test suite · CI pipeline definition · Kubernetes manifests · full 10-language i18n coverage (pattern is in place for 2 languages, see `frontend/lib/i18n.js`) · offline SOS queue with background sync · real cloud-storage upload wiring · production-grade GIS datasets for coastline/rivers/fault zones (this implementation uses reasonable point-based approximations, flagged in code comments) · refresh-token rotation.
