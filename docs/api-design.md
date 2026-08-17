# DisasterSOS India — API Design

Base URL: `{API_URL}/api` · All responses are JSON · Auth via `Authorization: Bearer <JWT>` where noted.

## Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/otp/request` | none | Request an OTP for a phone number |
| POST | `/auth/otp/verify` | none | Verify OTP, returns JWT + user |
| POST | `/auth/google` | none | Exchange a Firebase ID token for a session JWT |
| POST | `/auth/guest` | none | Issue a limited-scope guest JWT |
| POST | `/auth/admin/login` | none | Government email/password login, returns role-scoped JWT |

## SOS Reports

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/sos` | optional (guest allowed) | Create an SOS report; synchronously runs the verification pipeline and returns the verdict |
| GET | `/sos/:id` | optional | Fetch a report + its latest verification result |
| GET | `/sos` | optional | List reports. Citizens see only their own; admins see all. Query: `status`, `disasterType`, `district`, `severity`, `limit`, `offset` |
| PATCH | `/sos/:id/status` | admin | Override AI status. Body requires `status` and `reason` (written to `audit_logs`) |
| POST | `/sos/:id/reverify` | admin | Re-run the verification pipeline with fresh context |

## Shelters & Safe Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/shelters/nearest` | optional | Query: `lat`, `lng`, `disasterType`. Returns ranked shelters + straight-line/Directions-based route |
| GET | `/shelters` | optional | List all shelters, with occupancy. Query: `district`, `type` |
| POST | `/shelters` | admin | Create/update a shelter record (capacity, status) |

## Government / Admin

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/admin/dashboard` | admin | Aggregate counts: active/verified/fake by severity & disaster type, avg time-to-verify |
| GET | `/admin/heatmap` | admin | GeoJSON-like points `{lat, lng, severity}` for the live map |
| GET | `/admin/clusters` | admin | Nearby-report clustering for the current active set (display-time grouping only — see `ai-verification-engine.md`, does not alter individual report status) |

## Conventions

- All list endpoints are paginated (`limit` default 25, max 100) and return `{ data, total, limit, offset }`.
- All errors return `{ error: string }` with an appropriate HTTP status.
- `disasterType` enum: `earthquake | flood | heavy_rain | cyclone | tsunami | landslide | fire | building_collapse | other`
- `status` enum: `pending | verifying | verified_genuine | verified_fake | resolved | duplicate`
- `severity` enum: `very_low | low | medium | high | critical | extreme`
- Coordinates are always `{ latitude, longitude }` in WGS84 decimal degrees.
