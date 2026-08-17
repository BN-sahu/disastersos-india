-- DisasterSOS India — Database Schema (PostgreSQL + PostGIS)
-- Run against an empty database. Requires the postgis and pgcrypto extensions.

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ─────────────────────────────────────────────────────────────
-- Helper: keep a `location GEOGRAPHY(POINT)` column in sync with
-- latitude/longitude columns on insert/update, so every table that
-- needs spatial queries can just set lat/lng from application code.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_location_from_latlng() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ─────────────────────────────────────────────────────────────
-- users (citizens)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE users (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                TEXT,
  phone               TEXT UNIQUE,          -- E.164, e.g. +91XXXXXXXXXX
  phone_verified      BOOLEAN NOT NULL DEFAULT false,
  email               TEXT,
  google_uid          TEXT,                 -- Firebase/Google auth subject
  aadhaar_ref         TEXT,                 -- tokenized reference ONLY — never a raw Aadhaar number, see docs/architecture.md
  preferred_language  TEXT NOT NULL DEFAULT 'en',
  is_guest            BOOLEAN NOT NULL DEFAULT false,
  -- Advisory signal only. MUST NOT be used to auto-suppress dispatch of a new report.
  -- See docs/ai-verification-engine.md "Fake-SOS Detection".
  trust_score         NUMERIC NOT NULL DEFAULT 50 CHECK (trust_score BETWEEN 0 AND 100),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────────────────────
-- admin_users (government)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE admin_users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL,
  email          TEXT UNIQUE NOT NULL,
  password_hash  TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('district_officer','state_admin','super_admin')),
  district       TEXT,
  state          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────────────────────
-- sos_reports
-- ─────────────────────────────────────────────────────────────
CREATE TABLE sos_reports (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID REFERENCES users(id) ON DELETE SET NULL,
  disaster_type    TEXT NOT NULL CHECK (disaster_type IN
                     ('earthquake','flood','heavy_rain','cyclone','tsunami','landslide','fire','building_collapse','other')),
  description      TEXT,
  media_urls       JSONB NOT NULL DEFAULT '[]',   -- signed object-storage URLs, not raw binary
  latitude         DOUBLE PRECISION NOT NULL,
  longitude        DOUBLE PRECISION NOT NULL,
  location         GEOGRAPHY(POINT, 4326),
  address          TEXT,
  district         TEXT,
  state            TEXT,
  device_info      JSONB,
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN
                     ('pending','verifying','verified_genuine','verified_fake','resolved','duplicate')),
  is_guest_report  BOOLEAN NOT NULL DEFAULT false,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_sos_reports_location BEFORE INSERT OR UPDATE ON sos_reports
  FOR EACH ROW EXECUTE FUNCTION set_location_from_latlng();
CREATE INDEX idx_sos_reports_location   ON sos_reports USING GIST (location);
CREATE INDEX idx_sos_reports_status     ON sos_reports (status);
CREATE INDEX idx_sos_reports_type       ON sos_reports (disaster_type);
CREATE INDEX idx_sos_reports_created_at ON sos_reports (created_at DESC);
CREATE INDEX idx_sos_reports_district   ON sos_reports (district);

-- ─────────────────────────────────────────────────────────────
-- verification_results
-- ─────────────────────────────────────────────────────────────
CREATE TABLE verification_results (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sos_id                UUID NOT NULL REFERENCES sos_reports(id) ON DELETE CASCADE,
  is_genuine            BOOLEAN,
  probability           NUMERIC CHECK (probability BETWEEN 0 AND 100),
  confidence_score      NUMERIC CHECK (confidence_score BETWEEN 0 AND 100),
  severity              TEXT CHECK (severity IN ('very_low','low','medium','high','critical','extreme')),
  reasoning             TEXT,
  recommended_response  TEXT,
  key_signals            JSONB DEFAULT '[]',
  data_sources_used     JSONB DEFAULT '[]',
  rule_based_flags      JSONB DEFAULT '[]',   -- Decision Engine explanations, see decisionEngine.service.js
  context_snapshot       JSONB,                -- weather/news/historical context used, for audit
  model_version          TEXT,
  verified_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_verification_results_sos_id ON verification_results (sos_id);

-- ─────────────────────────────────────────────────────────────
-- historical_disasters
-- ─────────────────────────────────────────────────────────────
CREATE TABLE historical_disasters (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  disaster_type  TEXT NOT NULL,
  state          TEXT,
  district       TEXT,
  event_date     DATE,
  severity       TEXT,
  description    TEXT,
  source         TEXT,
  latitude       DOUBLE PRECISION,
  longitude      DOUBLE PRECISION,
  location       GEOGRAPHY(POINT, 4326),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_historical_disasters_location BEFORE INSERT OR UPDATE ON historical_disasters
  FOR EACH ROW EXECUTE FUNCTION set_location_from_latlng();
CREATE INDEX idx_historical_disasters_location ON historical_disasters USING GIST (location);
CREATE INDEX idx_historical_disasters_type     ON historical_disasters (disaster_type);

-- ─────────────────────────────────────────────────────────────
-- shelters
-- ─────────────────────────────────────────────────────────────
CREATE TABLE shelters (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name               TEXT NOT NULL,
  type               TEXT NOT NULL CHECK (type IN
                       ('relief_camp','hospital','police_station','fire_station','high_ground','open_ground')),
  latitude           DOUBLE PRECISION NOT NULL,
  longitude          DOUBLE PRECISION NOT NULL,
  location           GEOGRAPHY(POINT, 4326),
  capacity           INTEGER,
  current_occupancy  INTEGER NOT NULL DEFAULT 0,
  contact_number     TEXT,
  district           TEXT,
  state              TEXT,
  status             TEXT NOT NULL DEFAULT 'active',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_shelters_location BEFORE INSERT OR UPDATE ON shelters
  FOR EACH ROW EXECUTE FUNCTION set_location_from_latlng();
CREATE INDEX idx_shelters_location ON shelters USING GIST (location);
CREATE INDEX idx_shelters_type     ON shelters (type);

-- ─────────────────────────────────────────────────────────────
-- rescue_teams
-- ─────────────────────────────────────────────────────────────
CREATE TABLE rescue_teams (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                TEXT NOT NULL,
  team_type           TEXT,   -- NDRF, SDRF, local, medical, fire, ...
  current_latitude    DOUBLE PRECISION,
  current_longitude   DOUBLE PRECISION,
  location            GEOGRAPHY(POINT, 4326),
  status              TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','dispatched','busy','offline')),
  assigned_sos_id     UUID REFERENCES sos_reports(id) ON DELETE SET NULL,
  contact_number      TEXT,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_rescue_teams_location BEFORE INSERT OR UPDATE ON rescue_teams
  FOR EACH ROW EXECUTE FUNCTION set_location_from_latlng();

-- ─────────────────────────────────────────────────────────────
-- notifications
-- ─────────────────────────────────────────────────────────────
CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  sos_id      UUID REFERENCES sos_reports(id) ON DELETE CASCADE,
  title       TEXT,
  message     TEXT,
  type        TEXT,
  is_read     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_user_id ON notifications (user_id);

-- ─────────────────────────────────────────────────────────────
-- audit_logs — every admin action that changes a citizen-facing status
-- ─────────────────────────────────────────────────────────────
CREATE TABLE audit_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id     UUID,
  actor_type   TEXT NOT NULL CHECK (actor_type IN ('admin','system','user')),
  action       TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id    UUID,
  reason       TEXT,
  meta         JSONB,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_target ON audit_logs (target_table, target_id);
