# DisasterSOS India — Enhancement Changelog

## Version 0.2.0 — Platform Enhancement

### Summary

Enhanced the existing DisasterSOS India codebase into a production-ready emergency operations center dashboard with real-time situational awareness, AI-powered analysis, and comprehensive resource coordination.

---

### What Was Added

#### Frontend Enhancements

| Feature | File(s) | Description |
|---------|---------|-------------|
| **Mapbox GL Map** | `components/MapboxMap.jsx` | Mapbox GL integration with dark theme, severity-colored incident markers, team GPS markers, shelter capacity markers, disaster zone polygon overlay. Falls back to Leaflet/OSM when no token set. |
| **Live Map Page** | `app/dashboard/map/page.jsx` | Full-screen operations map with layer toggles, severity filters, incident detail side panel, floating stats overlay, real-time updates via Socket.IO. |
| **Toast Notifications** | `components/ToastNotification.jsx` | Severity-based toast notifications (critical/warning/success/info) with auto-dismiss, entrance animations, max 5 visible. |
| **Toast Bridge** | `components/ToastBridge.jsx` | Connects DisasterContext socket events to toast notifications. |
| **Error Boundary** | `components/ErrorBoundary.jsx` | React error boundary with emergency-themed fallback UI and retry button. |
| **Loading Skeletons** | `components/LoadingSkeletons.jsx` | Reusable skeleton loaders for lists, card grids, stat cards, and maps. Added to all list pages. |
| **Settings Page** | `app/settings/page.jsx` | User profile, WebSocket status, notification preferences with toggles, force refresh, system info. |
| **Mobile Sidebar** | `components/layout/Sidebar.jsx` | Responsive sidebar: hidden on mobile with hamburger → slide-over drawer with backdrop. Desktop retains collapse/expand. |

#### Backend Enhancements

| Feature | File(s) | Description |
|---------|---------|-------------|
| **Redis Service** | `services/redis.service.js` | Redis client with graceful fallback, presence tracking, caching helpers. |
| **Redis Socket.IO Adapter** | `src/index.js` | Optional Redis adapter for horizontal scaling. Falls back to single-instance. |
| **Enhanced Socket Handlers** | `sockets/index.js` | Presence tracking (online/offline users), typing indicators, periodic heartbeat, admin-scoped presence updates. |
| **Redis Config** | `config/index.js` | Added `REDIS_URL` configuration. |

#### Infrastructure

| Feature | File(s) | Description |
|---------|---------|-------------|
| **Redis in Docker** | `docker-compose.yml` | Redis 7 Alpine service with health checks, volume persistence. |
| **Seed Data** | `database/seed_ops_demo.sql` | Comprehensive demo: 8 users, active cyclone disaster, 18 incidents, 8 teams, 16 resources, 10 requests, 8 alerts — all geographically accurate for Chennai. |
| **Updated Env** | `backend/.env.example` | Added `MAPBOX_TOKEN` and `REDIS_URL` variables. |

#### Context & State Management

| Feature | File(s) | Description |
|---------|---------|-------------|
| **Socket → Context Bridge** | `context/DisasterContext.jsx` | Full Socket.IO event bridge: incident/request/team/alert/resource events directly update React state and trigger toast notifications. Reduced polling from 30s to 60s. |
| **Real-time Activity Feed** | `context/DisasterContext.jsx` | `realtimeEvents` array tracks all socket events for the activity ticker. |

### What Was Fixed

- **AppLayout broken imports**: Was importing from `../components/layout/Sidebar` (wrong path since it's already in `components/layout/`). Fixed to `./Sidebar`.
- **Dashboard layout duplication**: Unified to use shared `AppLayout` component.
- **Missing pages**: `/dashboard/map` and `/settings` sidebar links now work.
- **Responsive layout**: `ml-60` → `lg:ml-60` so content uses full width on mobile.

### Configuration

All new integrations have graceful fallbacks:

```
# New optional env vars (add to backend/.env)
MAPBOX_TOKEN=           # Leave blank for Leaflet/OSM fallback
REDIS_URL=redis://localhost:6379  # Leave blank for single-instance mode
```

### Running

```bash
docker-compose up --build   # Starts PostGIS + Redis + Backend + Frontend
```

Demo login (from seed data):
- Phone: `9876500001`, Password: `demo123` (Super Admin)
- Phone: `9876500004`, Password: `demo123` (Field Responder)
