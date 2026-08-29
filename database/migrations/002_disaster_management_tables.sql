-- DisasterSOS India — Migration 002: Disaster Management Platform Tables
-- Run AFTER schema.sql. Adds tables for full disaster management operations.

-- ─────────────────────────────────────────────────────────────
-- disasters — active disaster events
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS disasters (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  type             TEXT NOT NULL CHECK (type IN
                     ('earthquake','flood','heavy_rain','cyclone','tsunami','landslide','fire','building_collapse','wildfire','industrial','other')),
  severity         TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical','extreme')),
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('monitoring','active','escalating','declining','resolved','archived')),
  description      TEXT,
  start_date       TIMESTAMPTZ NOT NULL DEFAULT now(),
  end_date         TIMESTAMPTZ,
  affected_area    JSONB,            -- GeoJSON polygon or multipolygon
  center_latitude  DOUBLE PRECISION,
  center_longitude DOUBLE PRECISION,
  location         GEOGRAPHY(POINT, 4326),
  affected_people  INTEGER DEFAULT 0,
  casualties       INTEGER DEFAULT 0,
  district         TEXT,
  state            TEXT,
  country          TEXT DEFAULT 'India',
  created_by       UUID,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_disasters_location BEFORE INSERT OR UPDATE ON disasters
  FOR EACH ROW EXECUTE FUNCTION set_location_from_latlng();
CREATE INDEX idx_disasters_status ON disasters (status);
CREATE INDEX idx_disasters_type ON disasters (type);
CREATE INDEX idx_disasters_location ON disasters USING GIST (location);

-- ─────────────────────────────────────────────────────────────
-- incidents — individual incident reports (extends sos_reports concept)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS incidents (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  disaster_id      UUID REFERENCES disasters(id) ON DELETE SET NULL,
  reported_by      UUID,
  title            TEXT NOT NULL,
  description      TEXT,
  type             TEXT NOT NULL CHECK (type IN
                     ('flood_zone','building_collapse','stranded_persons','road_blockage','fire','medical_emergency',
                      'infrastructure_damage','landslide','power_outage','water_contamination','gas_leak','other')),
  severity         TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical','extreme')),
  status           TEXT NOT NULL DEFAULT 'reported' CHECK (status IN
                     ('reported','confirmed','in_progress','resolved','false_alarm','duplicate','archived')),
  latitude         DOUBLE PRECISION NOT NULL,
  longitude        DOUBLE PRECISION NOT NULL,
  location         GEOGRAPHY(POINT, 4326),
  address          TEXT,
  district         TEXT,
  state            TEXT,
  media_urls       JSONB NOT NULL DEFAULT '[]',
  audio_url        TEXT,
  video_url        TEXT,
  affected_count   INTEGER DEFAULT 0,
  ai_analysis      JSONB,             -- Gemini analysis result
  ai_severity      TEXT,               -- AI-suggested severity
  ai_classification TEXT,              -- AI-suggested type
  is_ai_analyzed   BOOLEAN DEFAULT false,
  is_duplicate     BOOLEAN DEFAULT false,
  duplicate_of     UUID REFERENCES incidents(id),
  assigned_team_id UUID,
  priority_score   NUMERIC DEFAULT 0,
  resolved_at      TIMESTAMPTZ,
  is_deleted       BOOLEAN DEFAULT false,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_incidents_location BEFORE INSERT OR UPDATE ON incidents
  FOR EACH ROW EXECUTE FUNCTION set_location_from_latlng();
CREATE INDEX idx_incidents_disaster_id ON incidents (disaster_id);
CREATE INDEX idx_incidents_status ON incidents (status);
CREATE INDEX idx_incidents_severity ON incidents (severity);
CREATE INDEX idx_incidents_type ON incidents (type);
CREATE INDEX idx_incidents_location ON incidents USING GIST (location);
CREATE INDEX idx_incidents_created_at ON incidents (created_at DESC);
CREATE INDEX idx_incidents_priority ON incidents (priority_score DESC);

-- ─────────────────────────────────────────────────────────────
-- emergency_requests — citizen help requests
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS emergency_requests (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  disaster_id       UUID REFERENCES disasters(id) ON DELETE SET NULL,
  incident_id       UUID REFERENCES incidents(id) ON DELETE SET NULL,
  requested_by      UUID,
  type              TEXT NOT NULL CHECK (type IN
                      ('medical','food_water','rescue','evacuation','shelter','missing_person','clothing','sanitation','other')),
  priority          TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','critical','life_threatening')),
  status            TEXT NOT NULL DEFAULT 'open' CHECK (status IN
                      ('open','assigned','in_progress','completed','cancelled','expired')),
  title             TEXT NOT NULL,
  description       TEXT,
  people_affected   INTEGER DEFAULT 1,
  latitude          DOUBLE PRECISION,
  longitude         DOUBLE PRECISION,
  location          GEOGRAPHY(POINT, 4326),
  address           TEXT,
  contact_phone     TEXT,
  contact_name      TEXT,
  assigned_team_id  UUID,
  assigned_at       TIMESTAMPTZ,
  completed_at      TIMESTAMPTZ,
  priority_score    NUMERIC DEFAULT 0,  -- computed priority
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_emergency_requests_location BEFORE INSERT OR UPDATE ON emergency_requests
  FOR EACH ROW EXECUTE FUNCTION set_location_from_latlng();
CREATE INDEX idx_emergency_requests_status ON emergency_requests (status);
CREATE INDEX idx_emergency_requests_priority ON emergency_requests (priority);
CREATE INDEX idx_emergency_requests_disaster_id ON emergency_requests (disaster_id);
CREATE INDEX idx_emergency_requests_location ON emergency_requests USING GIST (location);

-- ─────────────────────────────────────────────────────────────
-- resources — inventory tracking
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS resources (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  category         TEXT NOT NULL CHECK (category IN
                     ('food','water','medicine','rescue_equipment','vehicles','shelter_supplies','clothing',
                      'communication','fuel','generators','blankets','tents','first_aid','other')),
  quantity         INTEGER NOT NULL DEFAULT 0,
  unit             TEXT DEFAULT 'units',
  available        INTEGER NOT NULL DEFAULT 0,
  allocated        INTEGER NOT NULL DEFAULT 0,
  minimum_stock    INTEGER DEFAULT 0,
  latitude         DOUBLE PRECISION,
  longitude        DOUBLE PRECISION,
  location         GEOGRAPHY(POINT, 4326),
  warehouse_name   TEXT,
  address          TEXT,
  district         TEXT,
  state            TEXT,
  status           TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','low_stock','critical','depleted','incoming')),
  last_restocked   TIMESTAMPTZ,
  managed_by       UUID,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_resources_location BEFORE INSERT OR UPDATE ON resources
  FOR EACH ROW EXECUTE FUNCTION set_location_from_latlng();
CREATE INDEX idx_resources_category ON resources (category);
CREATE INDEX idx_resources_status ON resources (status);
CREATE INDEX idx_resources_location ON resources USING GIST (location);

-- ─────────────────────────────────────────────────────────────
-- resource_allocations — track allocations to incidents/requests
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS resource_allocations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id     UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  incident_id     UUID REFERENCES incidents(id) ON DELETE SET NULL,
  request_id      UUID REFERENCES emergency_requests(id) ON DELETE SET NULL,
  quantity        INTEGER NOT NULL,
  allocated_by    UUID,
  status          TEXT NOT NULL DEFAULT 'allocated' CHECK (status IN ('allocated','in_transit','delivered','returned','cancelled')),
  notes           TEXT,
  allocated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  delivered_at    TIMESTAMPTZ
);
CREATE INDEX idx_resource_allocations_resource ON resource_allocations (resource_id);
CREATE INDEX idx_resource_allocations_incident ON resource_allocations (incident_id);

-- ─────────────────────────────────────────────────────────────
-- Enhanced rescue_teams — add fields if not present
-- (We keep the original table and add columns via ALTER)
-- ─────────────────────────────────────────────────────────────
DO $$
BEGIN
  -- Add new columns to rescue_teams if they don't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='rescue_teams' AND column_name='member_count') THEN
    ALTER TABLE rescue_teams ADD COLUMN member_count INTEGER DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='rescue_teams' AND column_name='equipment') THEN
    ALTER TABLE rescue_teams ADD COLUMN equipment JSONB DEFAULT '[]';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='rescue_teams' AND column_name='specialization') THEN
    ALTER TABLE rescue_teams ADD COLUMN specialization TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='rescue_teams' AND column_name='current_mission') THEN
    ALTER TABLE rescue_teams ADD COLUMN current_mission TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='rescue_teams' AND column_name='district') THEN
    ALTER TABLE rescue_teams ADD COLUMN district TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='rescue_teams' AND column_name='state') THEN
    ALTER TABLE rescue_teams ADD COLUMN state TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='rescue_teams' AND column_name='last_location_update') THEN
    ALTER TABLE rescue_teams ADD COLUMN last_location_update TIMESTAMPTZ;
  END IF;

  -- Expand the status check constraint to include more statuses
  ALTER TABLE rescue_teams DROP CONSTRAINT IF EXISTS rescue_teams_status_check;
  ALTER TABLE rescue_teams ADD CONSTRAINT rescue_teams_status_check
    CHECK (status IN ('available','dispatched','on_mission','returning','busy','offline','standby'));
END $$;

-- ─────────────────────────────────────────────────────────────
-- alerts — system-wide alerts
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alerts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  disaster_id     UUID REFERENCES disasters(id) ON DELETE SET NULL,
  type            TEXT NOT NULL CHECK (type IN
                    ('disaster_warning','evacuation_order','weather_threat','road_closure','shelter_capacity',
                     'resource_shortage','critical_incident','all_clear','info','custom')),
  severity        TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('info','low','medium','high','critical','extreme')),
  title           TEXT NOT NULL,
  message         TEXT NOT NULL,
  target_area     TEXT,               -- district/state/zone
  target_roles    JSONB DEFAULT '[]', -- which roles should see this
  latitude        DOUBLE PRECISION,
  longitude       DOUBLE PRECISION,
  location        GEOGRAPHY(POINT, 4326),
  radius_km       NUMERIC,            -- alert radius
  is_active       BOOLEAN NOT NULL DEFAULT true,
  expires_at      TIMESTAMPTZ,
  created_by      UUID,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_alerts_location BEFORE INSERT OR UPDATE ON alerts
  FOR EACH ROW EXECUTE FUNCTION set_location_from_latlng();
CREATE INDEX idx_alerts_type ON alerts (type);
CREATE INDEX idx_alerts_is_active ON alerts (is_active);
CREATE INDEX idx_alerts_disaster_id ON alerts (disaster_id);

-- ─────────────────────────────────────────────────────────────
-- alert_reads — track which users read which alerts
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alert_reads (
  alert_id    UUID NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL,
  read_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (alert_id, user_id)
);

-- ─────────────────────────────────────────────────────────────
-- ai_analysis_log — audit trail for AI decisions
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ai_analysis_log (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_type   TEXT NOT NULL,       -- 'incident_analysis', 'severity_classification', 'situation_summary', etc.
  input_summary   TEXT,                -- brief summary of what was sent to AI
  output_summary  TEXT,                -- brief summary of AI response
  full_input      JSONB,               -- complete input (for audit)
  full_output     JSONB,               -- complete AI output
  model_used      TEXT,
  latency_ms      INTEGER,
  requested_by    UUID,
  incident_id     UUID REFERENCES incidents(id) ON DELETE SET NULL,
  disaster_id     UUID REFERENCES disasters(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_ai_analysis_log_type ON ai_analysis_log (analysis_type);
CREATE INDEX idx_ai_analysis_log_incident ON ai_analysis_log (incident_id);

-- ─────────────────────────────────────────────────────────────
-- Expand shelters table with amenities
-- ─────────────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='shelters' AND column_name='amenities') THEN
    ALTER TABLE shelters ADD COLUMN amenities JSONB DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='shelters' AND column_name='food_available') THEN
    ALTER TABLE shelters ADD COLUMN food_available BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='shelters' AND column_name='water_available') THEN
    ALTER TABLE shelters ADD COLUMN water_available BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='shelters' AND column_name='medical_available') THEN
    ALTER TABLE shelters ADD COLUMN medical_available BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='shelters' AND column_name='beds_available') THEN
    ALTER TABLE shelters ADD COLUMN beds_available INTEGER DEFAULT 0;
  END IF;
END $$;
