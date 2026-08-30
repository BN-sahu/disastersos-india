-- DisasterSOS India — Operational Demo Seed Data
-- Simulates an active Cyclone Emergency in Chennai, Tamil Nadu
-- with realistic incidents, teams, resources, requests, and alerts.
--
-- This file is idempotent-safe: uses ON CONFLICT DO NOTHING where possible.

-- ─────────────────────────────────────────────────────────────
-- Users (password: 'demo123' hashed with bcrypt, cost 10)
-- ─────────────────────────────────────────────────────────────
INSERT INTO users (id, phone, name, role, password_hash, district, state) VALUES
  ('a0000000-0000-0000-0000-000000000001', '9876500001', 'Cmdr. Rajesh Kumar', 'super_admin',       '$2b$10$LZbQK8mDT8wFQ8bD0q6yN.3TxWvPpXpXzHIGvU7eLEF/q.lLZt.Iy', 'Chennai', 'Tamil Nadu'),
  ('a0000000-0000-0000-0000-000000000002', '9876500002', 'IAS Priya Sharma',   'state_admin',       '$2b$10$LZbQK8mDT8wFQ8bD0q6yN.3TxWvPpXpXzHIGvU7eLEF/q.lLZt.Iy', 'Chennai', 'Tamil Nadu'),
  ('a0000000-0000-0000-0000-000000000003', '9876500003', 'DM Anand Iyer',      'district_officer',  '$2b$10$LZbQK8mDT8wFQ8bD0q6yN.3TxWvPpXpXzHIGvU7eLEF/q.lLZt.Iy', 'Chennai', 'Tamil Nadu'),
  ('a0000000-0000-0000-0000-000000000004', '9876500004', 'Capt. Arun Nair',    'field_responder',   '$2b$10$LZbQK8mDT8wFQ8bD0q6yN.3TxWvPpXpXzHIGvU7eLEF/q.lLZt.Iy', 'Chennai', 'Tamil Nadu'),
  ('a0000000-0000-0000-0000-000000000005', '9876500005', 'Dr. Meera Subramanian','medical_officer', '$2b$10$LZbQK8mDT8wFQ8bD0q6yN.3TxWvPpXpXzHIGvU7eLEF/q.lLZt.Iy', 'Chennai', 'Tamil Nadu'),
  ('a0000000-0000-0000-0000-000000000006', '9876500006', 'Sgt. Vikram Das',    'field_responder',   '$2b$10$LZbQK8mDT8wFQ8bD0q6yN.3TxWvPpXpXzHIGvU7eLEF/q.lLZt.Iy', 'Chennai', 'Tamil Nadu'),
  ('a0000000-0000-0000-0000-000000000007', '9876500007', 'Lakshmi Devi',       'volunteer',         '$2b$10$LZbQK8mDT8wFQ8bD0q6yN.3TxWvPpXpXzHIGvU7eLEF/q.lLZt.Iy', 'Chennai', 'Tamil Nadu'),
  ('a0000000-0000-0000-0000-000000000008', '9876500008', 'NGO Ops — AID India','ngo_coordinator',   '$2b$10$LZbQK8mDT8wFQ8bD0q6yN.3TxWvPpXpXzHIGvU7eLEF/q.lLZt.Iy', 'Chennai', 'Tamil Nadu')
ON CONFLICT (phone) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Active Disaster
-- ─────────────────────────────────────────────────────────────
INSERT INTO disasters (id, name, type, severity, status, description, center_latitude, center_longitude, affected_people, casualties, district, state, created_by) VALUES
  ('d0000000-0000-0000-0000-000000000001',
   'Cyclone Emergency — Chennai Metropolitan Area',
   'cyclone', 'extreme', 'active',
   'Severe cyclonic storm making landfall near Chennai. Sustained winds of 140 km/h with heavy rainfall exceeding 300mm in 24 hours. Multiple areas flooded, infrastructure damaged, thousands displaced. NDRF and SDRF teams deployed. State disaster management authority has declared emergency.',
   13.0827, 80.2707, 45000, 12,
   'Chennai', 'Tamil Nadu',
   'a0000000-0000-0000-0000-000000000001'
  )
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Incidents (20 across Chennai)
-- ─────────────────────────────────────────────────────────────
INSERT INTO incidents (id, disaster_id, reported_by, title, description, type, severity, status, latitude, longitude, address, district, state, affected_count, priority_score, media_urls) VALUES
  ('i0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004',
   'Residential building collapse — T. Nagar',
   'Three-story residential building partially collapsed due to waterlogged foundation. 8 families trapped on upper floors. Structural integrity compromised. NDRF team requested.',
   'building_collapse', 'extreme', 'in_progress', 13.0418, 80.2341,
   'T. Nagar, Zone 10', 'Chennai', 'Tamil Nadu', 32, 98, '[]'),

  ('i0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006',
   'Severe flooding — Velachery underpass',
   'Velachery–Guindy underpass completely submerged. Water level 6 feet. Multiple vehicles stranded with occupants. Three ambulances unable to pass.',
   'flood_zone', 'critical', 'in_progress', 13.0067, 80.2206,
   'Velachery Main Road', 'Chennai', 'Tamil Nadu', 120, 92, '[]'),

  ('i0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000005',
   'Hospital generator failure — Adyar',
   'Backup generator at District Government Hospital failed. ICU and NICU running on UPS backup with 2 hours remaining. 45 critical patients at risk.',
   'power_outage', 'extreme', 'confirmed', 13.0012, 80.2565,
   'Adyar, Gandhi Nagar', 'Chennai', 'Tamil Nadu', 45, 97, '[]'),

  ('i0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004',
   'Gas leak — Ambattur Industrial Estate',
   'Chlorine gas leak from damaged storage facility at industrial unit. Wind carrying fumes towards residential area. Evacuation of 500m radius initiated.',
   'gas_leak', 'critical', 'in_progress', 13.1143, 80.1548,
   'Ambattur Industrial Estate', 'Chennai', 'Tamil Nadu', 200, 95, '[]'),

  ('i0000000-0000-0000-0000-000000000005', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006',
   'Stranded families — Saidapet bridge',
   'Adyar river overflow has trapped ~15 families on the Saidapet bridge approach road. Water rising. Boat rescue required.',
   'stranded_persons', 'critical', 'reported', 13.0235, 80.2318,
   'Saidapet Bridge, Adyar River', 'Chennai', 'Tamil Nadu', 60, 88, '[]'),

  ('i0000000-0000-0000-0000-000000000006', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000007',
   'Road blockage — OMR toll plaza',
   'Large tree and electricity pole fallen across Old Mahabalipuram Road near Thoraipakkam. Both carriageways blocked. Live wire on road surface.',
   'road_blockage', 'high', 'confirmed', 12.9355, 80.2292,
   'OMR, Thoraipakkam', 'Chennai', 'Tamil Nadu', 0, 68, '[]'),

  ('i0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000005',
   'Medical emergency — Tambaram shelter',
   'Three elderly patients at Tambaram relief camp showing symptoms of acute dehydration and suspected leptospirosis. No medical officer on site.',
   'medical_emergency', 'critical', 'confirmed', 12.9249, 80.1000,
   'Tambaram West, Relief Camp', 'Chennai', 'Tamil Nadu', 3, 90, '[]'),

  ('i0000000-0000-0000-0000-000000000008', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004',
   'Flooding — Mambalam residential area',
   'Low-lying areas of West Mambalam submerged under 4 feet of water. 200+ houses affected. Residents on rooftops requesting evacuation.',
   'flood_zone', 'high', 'in_progress', 13.0385, 80.2219,
   'West Mambalam', 'Chennai', 'Tamil Nadu', 500, 82, '[]'),

  ('i0000000-0000-0000-0000-000000000009', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006',
   'Fire — Koyambedu market godown',
   'Fire reported in storage godown at Koyambedu market area. Electrical short circuit suspected. Adjacent fuel storage at risk.',
   'fire', 'high', 'in_progress', 13.0694, 80.1949,
   'Koyambedu Market Zone', 'Chennai', 'Tamil Nadu', 0, 78, '[]'),

  ('i0000000-0000-0000-0000-000000000010', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000007',
   'Water contamination — Perungudi',
   'Sewage overflow mixed with floodwater in Perungudi area. Residents reporting contaminated drinking water. Risk of waterborne disease outbreak.',
   'water_contamination', 'high', 'reported', 12.9634, 80.2457,
   'Perungudi, Zone 13', 'Chennai', 'Tamil Nadu', 1500, 75, '[]'),

  ('i0000000-0000-0000-0000-000000000011', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004',
   'Landslide risk — Guindy National Park area',
   'Heavy soil erosion near Guindy National Park boundary wall. Adjacent road showing cracks. Precautionary road closure recommended.',
   'landslide', 'medium', 'confirmed', 13.0064, 80.2353,
   'Guindy, IIT Campus Road', 'Chennai', 'Tamil Nadu', 0, 55, '[]'),

  ('i0000000-0000-0000-0000-000000000012', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006',
   'Infrastructure damage — Anna Flyover',
   'Structural cracks observed on Anna Flyover pillar near Gemini circle. Traffic diverted. Structural engineer assessment required urgently.',
   'infrastructure_damage', 'high', 'confirmed', 13.0604, 80.2553,
   'Anna Flyover, Gemini', 'Chennai', 'Tamil Nadu', 0, 70, '[]'),

  ('i0000000-0000-0000-0000-000000000013', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000005',
   'Stranded school bus — Porur',
   'School bus with 28 children and 3 staff stranded in floodwater near Porur Lake overflow. Water at axle height and rising slowly.',
   'stranded_persons', 'extreme', 'in_progress', 13.0366, 80.1568,
   'Porur Lake Road', 'Chennai', 'Tamil Nadu', 31, 96, '[]'),

  ('i0000000-0000-0000-0000-000000000014', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000007',
   'Power outage — Mylapore grid',
   'Major power grid failure affecting entire Mylapore area. Estimated 50,000 residents without power. Substation reported submerged.',
   'power_outage', 'high', 'reported', 13.0339, 80.2707,
   'Mylapore, Zone 9', 'Chennai', 'Tamil Nadu', 50000, 72, '[]'),

  ('i0000000-0000-0000-0000-000000000015', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004',
   'Flooding — Cooum River overflow',
   'Cooum river has breached banks near Chintadripet. Slum settlements on banks fully inundated. Immediate evacuation required.',
   'flood_zone', 'critical', 'in_progress', 13.0691, 80.2640,
   'Chintadripet, Cooum Banks', 'Chennai', 'Tamil Nadu', 800, 90, '[]'),

  ('i0000000-0000-0000-0000-000000000016', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006',
   'Minor flooding — Nungambakkam',
   'Waterlogging on Nungambakkam High Road. Traffic disrupted but passable. Storm drains overloaded.',
   'flood_zone', 'low', 'reported', 13.0604, 80.2408,
   'Nungambakkam High Road', 'Chennai', 'Tamil Nadu', 0, 25, '[]'),

  ('i0000000-0000-0000-0000-000000000017', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000005',
   'Medical camp overwhelmed — Anna Nagar',
   'Temporary medical camp at Anna Nagar has received 200+ patients. Shortage of IV fluids and oral rehydration salts.',
   'medical_emergency', 'high', 'in_progress', 13.0850, 80.2101,
   'Anna Nagar, Zone 8', 'Chennai', 'Tamil Nadu', 200, 76, '[]'),

  ('i0000000-0000-0000-0000-000000000018', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000007',
   'Road blockage — ECR Uthandi',
   'Fallen telecommunications tower blocking East Coast Road near Uthandi. Both lanes blocked. Crane required for removal.',
   'road_blockage', 'medium', 'reported', 12.8886, 80.2410,
   'ECR, Uthandi', 'Chennai', 'Tamil Nadu', 0, 42, '[]')
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Rescue Teams
-- ─────────────────────────────────────────────────────────────
INSERT INTO rescue_teams (id, name, team_type, status, contact_number, current_latitude, current_longitude, member_count, equipment, specialization, current_mission, district, state) VALUES
  ('t0000000-0000-0000-0000-000000000001', 'NDRF Alpha — Chennai',     'ndrf',       'on_mission',  '044-26500001', 13.0418, 80.2341, 45,  '["hydraulic rescue tools","inflatable boats","diving gear","thermal imaging cameras"]',       'Urban search & rescue',  'Building collapse rescue at T. Nagar',         'Chennai', 'Tamil Nadu'),
  ('t0000000-0000-0000-0000-000000000002', 'NDRF Bravo — Chennai',     'ndrf',       'on_mission',  '044-26500002', 13.0067, 80.2206, 40,  '["motorized boats","life jackets","rope rescue kits","portable generators"]',                  'Flood rescue',           'Flood evacuation at Velachery underpass',       'Chennai', 'Tamil Nadu'),
  ('t0000000-0000-0000-0000-000000000003', 'SDRF Unit 3 — Tamil Nadu', 'sdrf',       'on_mission',  '044-26500003', 13.0366, 80.1568, 30,  '["rescue boats","first aid kits","megaphones","searchlights"]',                                'Swift water rescue',     'School bus rescue at Porur Lake',               'Chennai', 'Tamil Nadu'),
  ('t0000000-0000-0000-0000-000000000004', 'Fire & Rescue — Zone 8',   'fire_rescue','on_mission',  '044-26500004', 13.0694, 80.1949, 20,  '["fire engines","foam equipment","breathing apparatus","ladders"]',                             'Fire suppression',       'Fire containment at Koyambedu godown',          'Chennai', 'Tamil Nadu'),
  ('t0000000-0000-0000-0000-000000000005', 'Medical Response Unit 1',  'medical',    'dispatched',  '044-26500005', 13.0012, 80.2565, 15,  '["mobile ICU","defibrillators","emergency surgical kits","oxygen cylinders"]',                 'Emergency medicine',     'Deploying to Adyar hospital',                   'Chennai', 'Tamil Nadu'),
  ('t0000000-0000-0000-0000-000000000006', 'Volunteer Corps — Chennai','volunteer',  'available',   '044-26500006', 13.0827, 80.2707, 50,  '["sandbags","manual pumps","basic first aid kits","communication radios"]',                    'Shelter management',     NULL,                                            'Chennai', 'Tamil Nadu'),
  ('t0000000-0000-0000-0000-000000000007', 'NDRF Charlie — Reserve',   'ndrf',       'available',   '044-26500007', 13.0900, 80.2800, 45,  '["complete NDRF kit","K9 unit","underwater cameras","GPS trackers"]',                           'Deep water rescue',      NULL,                                            'Chennai', 'Tamil Nadu'),
  ('t0000000-0000-0000-0000-000000000008', 'NGO Team — AID India',     'ngo',        'on_mission',  '044-26500008', 13.0691, 80.2640, 25,  '["relief kits","food packets","water purifiers","tarpaulins"]',                                'Community relief',       'Relief distribution at Cooum River camps',      'Chennai', 'Tamil Nadu')
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Resources
-- ─────────────────────────────────────────────────────────────
INSERT INTO resources (id, name, category, quantity, unit, available, allocated, minimum_stock, warehouse_name, district, state, status, latitude, longitude) VALUES
  ('r0000000-0000-0000-0000-000000000001', 'Inflatable Rescue Boats',     'rescue_equipment',  25,    'units',   8,   17,  10,  'NDRF Warehouse, Alandur',       'Chennai', 'Tamil Nadu', 'critical',  13.0020, 80.2050),
  ('r0000000-0000-0000-0000-000000000002', 'Life Jackets (Adult)',         'rescue_equipment',  500,   'units',   120, 380, 100, 'NDRF Warehouse, Alandur',       'Chennai', 'Tamil Nadu', 'low_stock', 13.0020, 80.2050),
  ('r0000000-0000-0000-0000-000000000003', 'Diesel Fuel',                 'fuel',              5000,  'liters',  800, 4200, 1000,'Corporation Depot, Guindy',     'Chennai', 'Tamil Nadu', 'critical',  13.0064, 80.2200),
  ('r0000000-0000-0000-0000-000000000004', 'Drinking Water Bottles (1L)', 'water',             20000, 'bottles', 6500, 13500, 5000,'Relief Hub, Anna Nagar',      'Chennai', 'Tamil Nadu', 'available', 13.0850, 80.2101),
  ('r0000000-0000-0000-0000-000000000005', 'Rice + Dal Food Packets',     'food',              15000, 'packets', 4200, 10800, 3000,'Corporation Warehouse',       'Chennai', 'Tamil Nadu', 'available', 13.0827, 80.2707),
  ('r0000000-0000-0000-0000-000000000006', 'ORS Sachets',                 'medicine',          3000,  'sachets', 200, 2800, 500, 'District Medical Store',        'Chennai', 'Tamil Nadu', 'depleted',  13.0836, 80.2745),
  ('r0000000-0000-0000-0000-000000000007', 'IV Fluid Bags (NS/RL)',       'medicine',          1000,  'bags',    180, 820,  200, 'District Medical Store',        'Chennai', 'Tamil Nadu', 'critical',  13.0836, 80.2745),
  ('r0000000-0000-0000-0000-000000000008', 'Tarpaulin Sheets (12x15ft)',  'shelter_supplies',  2000,  'sheets',  450, 1550, 300, 'Corporation Depot, Guindy',     'Chennai', 'Tamil Nadu', 'available', 13.0064, 80.2200),
  ('r0000000-0000-0000-0000-000000000009', 'Emergency Blankets',          'blankets',          5000,  'units',   1800, 3200, 1000,'Relief Hub, Anna Nagar',       'Chennai', 'Tamil Nadu', 'available', 13.0850, 80.2101),
  ('r0000000-0000-0000-0000-000000000010', 'Portable Generators (5kVA)',  'generators',        30,    'units',   5,   25,  8,   'TNEB Emergency Store',          'Chennai', 'Tamil Nadu', 'critical',  13.0500, 80.2500),
  ('r0000000-0000-0000-0000-000000000011', 'First Aid Kits',              'first_aid',         500,   'kits',    90,  410, 100, 'District Medical Store',        'Chennai', 'Tamil Nadu', 'critical',  13.0836, 80.2745),
  ('r0000000-0000-0000-0000-000000000012', 'Tents (Family-size)',         'tents',             400,   'units',   60,  340, 50,  'NDRF Warehouse, Alandur',       'Chennai', 'Tamil Nadu', 'available', 13.0020, 80.2050),
  ('r0000000-0000-0000-0000-000000000013', 'Communication Radios',        'communication',     100,   'units',   15,  85,  20,  'Police Control Room, Egmore',   'Chennai', 'Tamil Nadu', 'critical',  13.0734, 80.2619),
  ('r0000000-0000-0000-0000-000000000014', 'Chlorine Tablets (Water)',     'medicine',          10000, 'tablets', 3000, 7000, 2000,'Public Health Dept Store',     'Chennai', 'Tamil Nadu', 'available', 13.0600, 80.2600),
  ('r0000000-0000-0000-0000-000000000015', 'Sandbags (Empty)',             'rescue_equipment',  8000,  'bags',    0,   8000, 2000,'Corporation Depot, Guindy',     'Chennai', 'Tamil Nadu', 'depleted',  13.0064, 80.2200),
  ('r0000000-0000-0000-0000-000000000016', 'Ambulances',                   'vehicles',          12,    'units',   3,   9,   4,   'GH Ambulance Bay',              'Chennai', 'Tamil Nadu', 'critical',  13.0836, 80.2745)
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Emergency Requests
-- ─────────────────────────────────────────────────────────────
INSERT INTO emergency_requests (id, disaster_id, type, priority, status, title, description, people_affected, latitude, longitude, address, contact_phone, contact_name, priority_score) VALUES
  ('q0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001',
   'rescue', 'life_threatening', 'in_progress',
   'Family trapped on rooftop — Velachery',
   'Family of 6 including 2 infants trapped on rooftop. Water level rising. No access to food or water for 14 hours.', 6,
   13.0067, 80.2210, 'Velachery 3rd Cross Street', '9876543210', 'Ramesh K.', 98),

  ('q0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001',
   'medical', 'critical', 'assigned',
   'Pregnant woman needs evacuation — Saidapet',
   'Woman in 9th month, experiencing contractions. Nearest hospital inaccessible due to flooding. Requires boat evacuation to GH.', 1,
   13.0235, 80.2310, 'Saidapet, 1st Main Road', '9876543211', 'Kavitha S.', 95),

  ('q0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000001',
   'food_water', 'high', 'open',
   'Relief supplies needed — Adyar slum area',
   '200+ people in Adyar slum area without food or clean water for 2 days. Children showing signs of dehydration.', 200,
   13.0012, 80.2500, 'Adyar, Santhome Colony', '9876543212', 'Community Leader Murugan', 85),

  ('q0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000001',
   'evacuation', 'critical', 'in_progress',
   'Evacuation — Cooum riverbank settlement',
   'Entire riverside settlement of 80 families needs immediate evacuation. River level rising rapidly. Some residents refusing to leave.', 320,
   13.0691, 80.2650, 'Cooum River North Bank', '9876543213', 'Ward Councillor Selvi', 92),

  ('q0000000-0000-0000-0000-000000000005', 'd0000000-0000-0000-0000-000000000001',
   'shelter', 'high', 'open',
   'Shelter needed for 50 displaced families — Tambaram',
   'Displaced families from low-lying areas need emergency shelter. Currently gathered at Tambaram bus stop with no cover.', 200,
   12.9249, 80.1050, 'Tambaram Bus Stand', '9876543214', 'Suresh M.', 78),

  ('q0000000-0000-0000-0000-000000000006', 'd0000000-0000-0000-0000-000000000001',
   'medical', 'high', 'open',
   'Dialysis patient needs transport — Chromepet',
   'Chronic kidney patient missed scheduled dialysis session. Condition deteriorating. Needs transport to any functional dialysis center.', 1,
   12.9516, 80.1419, 'Chromepet, New Colony', '9876543215', 'Ganesh P.', 82),

  ('q0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000001',
   'rescue', 'critical', 'assigned',
   'Elderly couple trapped — Mylapore',
   'Elderly couple (ages 78, 74) trapped in ground floor. Water above waist height. Both are diabetic and require medication.', 2,
   13.0339, 80.2700, 'Mylapore, Kutchery Road', '9876543216', 'Neighbour — Rajan', 90),

  ('q0000000-0000-0000-0000-000000000008', 'd0000000-0000-0000-0000-000000000001',
   'missing_person', 'high', 'open',
   'Missing child — T. Nagar relief camp',
   '6-year-old boy named Karthik separated from parents during evacuation. Last seen near T. Nagar bus terminus wearing blue shirt.', 1,
   13.0418, 80.2341, 'T. Nagar Bus Terminus', '9876543217', 'Mother — Deepa', 80),

  ('q0000000-0000-0000-0000-000000000009', 'd0000000-0000-0000-0000-000000000001',
   'food_water', 'medium', 'assigned',
   'Water purification tablets — Perungudi',
   'Contaminated water reported in Perungudi area. Residents need water purification tablets and clean water supply.', 1500,
   12.9634, 80.2457, 'Perungudi, Main Road', '9876543218', 'RWA Secretary', 72),

  ('q0000000-0000-0000-0000-000000000010', 'd0000000-0000-0000-0000-000000000001',
   'other', 'medium', 'open',
   'Generator needed — Besant Nagar community hall',
   'Community hall serving as unofficial shelter for 100 people. No electricity. Generator needed for lighting and phone charging.', 100,
   13.0002, 80.2663, 'Besant Nagar, 3rd Avenue', '9876543219', 'RWA President', 60)
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Alerts
-- ─────────────────────────────────────────────────────────────
INSERT INTO alerts (id, disaster_id, type, severity, title, message, target_area, is_active, created_by) VALUES
  ('al000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001',
   'disaster_warning', 'extreme',
   'EXTREME WEATHER WARNING — Cyclone Landfall Imminent',
   'IMD has issued a Red Alert for Chennai and adjoining districts. Cyclonic storm expected to make landfall between 6 PM and 9 PM. All residents advised to stay indoors. Emergency services on high alert.',
   'Chennai, Kanchipuram, Tiruvallur', true, 'a0000000-0000-0000-0000-000000000001'),

  ('al000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001',
   'evacuation_order', 'critical',
   'MANDATORY EVACUATION — Cooum & Adyar riverbanks',
   'All residents within 200 meters of Cooum and Adyar river banks must evacuate immediately to designated relief camps. Contact 1070 for transport assistance.',
   'Chennai — Cooum, Adyar corridors', true, 'a0000000-0000-0000-0000-000000000002'),

  ('al000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000001',
   'road_closure', 'high',
   'Road Closures — 14 major routes blocked',
   'The following roads are closed: OMR (Thoraipakkam–Sholinganallur), Anna Flyover, Velachery Main Road, Mount Road underpass, Saidapet Bridge. Use alternative routes.',
   'Chennai Metropolitan Area', true, 'a0000000-0000-0000-0000-000000000003'),

  ('al000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000001',
   'resource_shortage', 'critical',
   'CRITICAL: Rescue boats and diesel fuel running low',
   'Rescue boat availability has dropped to 32%. Diesel fuel reserves critical at 16%. Emergency procurement underway. Requesting additional boats from Kanchipuram and Tiruvallur districts.',
   'Chennai', true, 'a0000000-0000-0000-0000-000000000001'),

  ('al000000-0000-0000-0000-000000000005', 'd0000000-0000-0000-0000-000000000001',
   'shelter_capacity', 'high',
   'Shelter capacity warning — Velachery relief camp at 85%',
   'Velachery Corporation Relief Camp approaching capacity. Redirect new arrivals to Anna Nagar Open Ground or Tambaram West camp.',
   'Chennai — Velachery', true, 'a0000000-0000-0000-0000-000000000003'),

  ('al000000-0000-0000-0000-000000000006', 'd0000000-0000-0000-0000-000000000001',
   'weather_threat', 'high',
   'Heavy Rainfall Warning — Next 12 hours',
   'IMD predicts additional 150-200mm rainfall in next 12 hours over Chennai and suburbs. Flash flood risk elevated for low-lying areas.',
   'Chennai, Chengalpattu', true, 'a0000000-0000-0000-0000-000000000001'),

  ('al000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000001',
   'critical_incident', 'extreme',
   'HOSPITAL POWER FAILURE — Adyar District Hospital',
   'Backup generator failure at Adyar District Government Hospital. ICU patients at risk. Portable generators being dispatched. Priority one.',
   'Chennai — Adyar', true, 'a0000000-0000-0000-0000-000000000005'),

  ('al000000-0000-0000-0000-000000000008', 'd0000000-0000-0000-0000-000000000001',
   'info', 'info',
   'NDRF reinforcements arriving from Hyderabad',
   'Two additional NDRF battalions (90 personnel) departing from Hyderabad by IAF transport. ETA: 4 hours. Will be deployed to T. Nagar and Saidapet sectors.',
   'Chennai', true, 'a0000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Update shelter occupancy to reflect active emergency
-- ─────────────────────────────────────────────────────────────
UPDATE shelters SET current_occupancy = 255 WHERE name LIKE '%Velachery%';
UPDATE shelters SET current_occupancy = 180 WHERE name LIKE '%Kandivali%';
UPDATE shelters SET current_occupancy = 120 WHERE name LIKE '%Ernakulam%';
