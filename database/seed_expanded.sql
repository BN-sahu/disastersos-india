-- DisasterSOS India — Expanded seed data: Cyclone Emergency — Chennai scenario
-- Run AFTER 002_disaster_management_tables.sql

-- ─────────────────────────────────────────────────────────────
-- Admin user for testing (password: admin123)
-- ─────────────────────────────────────────────────────────────
INSERT INTO admin_users (name, email, password_hash, role, district, state) VALUES
('Dr. Priya Sharma', 'admin@disastersos.in', '$2a$10$rQEY7zTK8H5E2U8aB7V5XuN1K5v3ZlCqYtR1Z4pK7H0vX8B2W6dTi', 'super_admin', NULL, NULL),
('Rajesh Kumar', 'responder@disastersos.in', '$2a$10$rQEY7zTK8H5E2U8aB7V5XuN1K5v3ZlCqYtR1Z4pK7H0vX8B2W6dTi', 'district_officer', 'Chennai', 'Tamil Nadu'),
('Anitha Venkatesh', 'state@disastersos.in', '$2a$10$rQEY7zTK8H5E2U8aB7V5XuN1K5v3ZlCqYtR1Z4pK7H0vX8B2W6dTi', 'state_admin', NULL, 'Tamil Nadu')
ON CONFLICT (email) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Active disaster: Cyclone Vardha-II (fictional scenario)
-- ─────────────────────────────────────────────────────────────
INSERT INTO disasters (id, name, type, severity, status, description, start_date, center_latitude, center_longitude, affected_people, casualties, district, state, affected_area) VALUES
('d1000000-0000-0000-0000-000000000001', 'Cyclone Vardha-II', 'cyclone', 'critical', 'active',
 'Category 4 cyclone making landfall near Chennai coast. Sustained winds of 185 km/h with heavy rainfall expected for 48 hours. Storm surge warning for coastal areas up to 3m.',
 now() - interval '6 hours', 13.0827, 80.2707, 245000, 12, 'Chennai', 'Tamil Nadu',
 '{"type":"Polygon","coordinates":[[[79.9,12.7],[80.6,12.7],[80.6,13.4],[79.9,13.4],[79.9,12.7]]]}');

-- ─────────────────────────────────────────────────────────────
-- Incidents across Chennai
-- ─────────────────────────────────────────────────────────────
INSERT INTO incidents (id, disaster_id, title, description, type, severity, status, latitude, longitude, address, district, state, affected_count, priority_score) VALUES
('i1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001',
 'Severe flooding in Velachery', 'Water level rising to 4 feet in residential areas. Multiple families stranded on rooftops. Power lines down.',
 'flood_zone', 'critical', 'confirmed', 13.0067, 80.2206, 'Velachery Main Road, Chennai', 'Chennai', 'Tamil Nadu', 350, 95),

('i1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000001',
 'Building collapse in T. Nagar', 'Three-story residential building partially collapsed. Estimated 15-20 people trapped under debris.',
 'building_collapse', 'extreme', 'in_progress', 13.0418, 80.2341, 'Pondy Bazaar, T. Nagar, Chennai', 'Chennai', 'Tamil Nadu', 20, 99),

('i1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000001',
 'Road blockage on OMR', 'Fallen trees and debris blocking 2km stretch of Old Mahabalipuram Road. Emergency vehicles cannot pass.',
 'road_blockage', 'high', 'confirmed', 12.9516, 80.2270, 'OMR Thoraipakkam, Chennai', 'Chennai', 'Tamil Nadu', 0, 75),

('i1000000-0000-0000-0000-000000000004', 'd1000000-0000-0000-0000-000000000001',
 'Stranded families in Adyar', 'Approximately 80 families stranded due to Adyar river overflow. Water entering ground floors.',
 'stranded_persons', 'critical', 'confirmed', 13.0063, 80.2574, 'Adyar River Bank, Chennai', 'Chennai', 'Tamil Nadu', 280, 92),

('i1000000-0000-0000-0000-000000000005', 'd1000000-0000-0000-0000-000000000001',
 'Power outage in Mylapore', 'Complete power failure affecting 12 blocks. Hospital backup generators running low on fuel.',
 'power_outage', 'high', 'reported', 13.0368, 80.2676, 'Mylapore, Chennai', 'Chennai', 'Tamil Nadu', 5000, 70),

('i1000000-0000-0000-0000-000000000006', 'd1000000-0000-0000-0000-000000000001',
 'Medical emergency at Tambaram', 'Dialysis center flooded. 8 patients need immediate evacuation to functioning hospital.',
 'medical_emergency', 'extreme', 'in_progress', 12.9249, 80.1000, 'Tambaram Medical Center, Chennai', 'Chennai', 'Tamil Nadu', 8, 98),

('i1000000-0000-0000-0000-000000000007', 'd1000000-0000-0000-0000-000000000001',
 'Flooding at Porur Lake', 'Porur Lake breached eastern bund. Water rapidly flooding surrounding residential areas.',
 'flood_zone', 'critical', 'confirmed', 13.0382, 80.1569, 'Porur Lake Area, Chennai', 'Chennai', 'Tamil Nadu', 1200, 88),

('i1000000-0000-0000-0000-000000000008', 'd1000000-0000-0000-0000-000000000001',
 'Gas leak in Guindy Industrial', 'Chemical storage facility reporting gas leak due to structural damage from winds.',
 'gas_leak', 'extreme', 'in_progress', 13.0067, 80.2206, 'Guindy Industrial Estate, Chennai', 'Chennai', 'Tamil Nadu', 500, 97),

('i1000000-0000-0000-0000-000000000009', 'd1000000-0000-0000-0000-000000000001',
 'Water contamination in Perambur', 'Flood waters have contaminated municipal water supply. Reports of diarrhea cases rising.',
 'water_contamination', 'high', 'reported', 13.1145, 80.2329, 'Perambur, Chennai', 'Chennai', 'Tamil Nadu', 8000, 72),

('i1000000-0000-0000-0000-000000000010', 'd1000000-0000-0000-0000-000000000001',
 'Landslide on ECR', 'Minor landslide blocking East Coast Road near Covelong. Vehicles stranded.',
 'landslide', 'medium', 'reported', 12.7889, 80.2523, 'ECR near Covelong, Chennai', 'Chennai', 'Tamil Nadu', 30, 45),

('i1000000-0000-0000-0000-000000000011', 'd1000000-0000-0000-0000-000000000001',
 'Roof collapse at Anna Nagar school', 'School roof partially collapsed. No students present (evacuated earlier). Building unstable.',
 'infrastructure_damage', 'medium', 'confirmed', 13.0850, 80.2101, 'Anna Nagar, Chennai', 'Chennai', 'Tamil Nadu', 0, 40),

('i1000000-0000-0000-0000-000000000012', 'd1000000-0000-0000-0000-000000000001',
 'Flooding at Chennai Central Station', 'Railway station ground level flooded. 500+ passengers stranded. Trains suspended.',
 'flood_zone', 'high', 'in_progress', 13.0827, 80.2707, 'Chennai Central Railway Station', 'Chennai', 'Tamil Nadu', 500, 80);

-- ─────────────────────────────────────────────────────────────
-- Emergency Requests
-- ─────────────────────────────────────────────────────────────
INSERT INTO emergency_requests (id, disaster_id, incident_id, type, priority, status, title, description, people_affected, latitude, longitude, address, contact_phone, contact_name, priority_score) VALUES
('r1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', 'i1000000-0000-0000-0000-000000000002',
 'rescue', 'life_threatening', 'in_progress', 'Trapped persons — T. Nagar building collapse',
 'At least 15 people believed trapped. Need heavy rescue equipment and medical teams.', 20,
 13.0418, 80.2341, 'Pondy Bazaar, T. Nagar', '+919876543210', 'Inspector Ravi', 99),

('r1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000001', 'i1000000-0000-0000-0000-000000000006',
 'medical', 'life_threatening', 'assigned', 'Dialysis patients need evacuation',
 '8 patients on dialysis at Tambaram Medical Center. Facility flooded, equipment failing.', 8,
 12.9249, 80.1000, 'Tambaram Medical Center', '+919876543211', 'Dr. Suresh', 98),

('r1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000001', 'i1000000-0000-0000-0000-000000000004',
 'rescue', 'critical', 'open', 'Boat rescue needed — Adyar families',
 '80 families stranded on upper floors. Water rising. Need boats for evacuation.', 280,
 13.0063, 80.2574, 'Adyar River Bank', '+919876543212', 'Murugan S.', 92),

('r1000000-0000-0000-0000-000000000004', 'd1000000-0000-0000-0000-000000000001', 'i1000000-0000-0000-0000-000000000001',
 'food_water', 'high', 'open', 'Food and water for Velachery evacuees',
 'Approximately 350 people evacuated to community hall. Running out of drinking water and food.', 350,
 13.0067, 80.2206, 'Velachery Community Hall', '+919876543213', 'Lakshmi K.', 78),

('r1000000-0000-0000-0000-000000000005', 'd1000000-0000-0000-0000-000000000001', NULL,
 'shelter', 'high', 'open', 'Shelter needed for Porur Lake displaced families',
 'Over 200 families displaced from Porur Lake area. Need immediate shelter and basic supplies.', 800,
 13.0382, 80.1569, 'Porur, Chennai', '+919876543214', 'Arjun V.', 82),

('r1000000-0000-0000-0000-000000000006', 'd1000000-0000-0000-0000-000000000001', 'i1000000-0000-0000-0000-000000000005',
 'other', 'high', 'open', 'Generator fuel for Mylapore hospital',
 'Hospital backup generators have 4 hours of fuel left. Need diesel delivery urgently.', 200,
 13.0368, 80.2676, 'Mylapore Hospital', '+919876543215', 'Dr. Patel', 85),

('r1000000-0000-0000-0000-000000000007', 'd1000000-0000-0000-0000-000000000001', 'i1000000-0000-0000-0000-000000000009',
 'medical', 'critical', 'open', 'Medical supplies for waterborne disease outbreak',
 'Rising cases of diarrhea and waterborne diseases in Perambur. Need ORS, antibiotics, and water purification tablets.', 500,
 13.1145, 80.2329, 'Perambur PHC', '+919876543216', 'Dr. Anita', 75),

('r1000000-0000-0000-0000-000000000008', 'd1000000-0000-0000-0000-000000000001', 'i1000000-0000-0000-0000-000000000012',
 'evacuation', 'high', 'assigned', 'Evacuate passengers from Chennai Central',
 'Need buses to evacuate 500+ stranded passengers from flooded railway station.', 500,
 13.0827, 80.2707, 'Chennai Central Station', '+919876543217', 'Station Master', 80),

('r1000000-0000-0000-0000-000000000009', 'd1000000-0000-0000-0000-000000000001', NULL,
 'missing_person', 'critical', 'open', 'Missing elderly couple — Adyar',
 'Elderly couple (ages 72 & 68) missing since flooding. Last seen at ground floor home near Adyar bridge.', 2,
 13.0063, 80.2574, 'Near Adyar Bridge', '+919876543218', 'Ramesh (son)', 88);

-- ─────────────────────────────────────────────────────────────
-- Resources
-- ─────────────────────────────────────────────────────────────
INSERT INTO resources (id, name, category, quantity, unit, available, allocated, minimum_stock, latitude, longitude, warehouse_name, address, district, state, status) VALUES
('res10000-0000-0000-0000-000000000001', 'Drinking Water (20L cans)', 'water', 5000, 'cans', 3200, 1800, 1000, 13.0674, 80.2376, 'Central Warehouse', 'Egmore, Chennai', 'Chennai', 'Tamil Nadu', 'available'),
('res10000-0000-0000-0000-000000000002', 'Ready-to-eat meal packs', 'food', 8000, 'packs', 5500, 2500, 2000, 13.0674, 80.2376, 'Central Warehouse', 'Egmore, Chennai', 'Chennai', 'Tamil Nadu', 'available'),
('res10000-0000-0000-0000-000000000003', 'First Aid Kits', 'first_aid', 500, 'kits', 280, 220, 100, 13.0674, 80.2376, 'Central Warehouse', 'Egmore, Chennai', 'Chennai', 'Tamil Nadu', 'available'),
('res10000-0000-0000-0000-000000000004', 'Inflatable Rescue Boats', 'rescue_equipment', 25, 'boats', 8, 17, 5, 13.0827, 80.2707, 'Marina Station', 'Marina Beach, Chennai', 'Chennai', 'Tamil Nadu', 'low_stock'),
('res10000-0000-0000-0000-000000000005', 'Ambulances', 'vehicles', 15, 'vehicles', 4, 11, 3, 13.0836, 80.2745, 'GGH Fleet', 'Government General Hospital, Chennai', 'Chennai', 'Tamil Nadu', 'low_stock'),
('res10000-0000-0000-0000-000000000006', 'Diesel Generator Sets', 'generators', 12, 'sets', 3, 9, 4, 13.0674, 80.2376, 'Central Warehouse', 'Egmore, Chennai', 'Chennai', 'Tamil Nadu', 'critical'),
('res10000-0000-0000-0000-000000000007', 'Emergency Blankets', 'blankets', 3000, 'pieces', 1800, 1200, 500, 13.0674, 80.2376, 'Central Warehouse', 'Egmore, Chennai', 'Chennai', 'Tamil Nadu', 'available'),
('res10000-0000-0000-0000-000000000008', 'Tarpaulin Sheets', 'tents', 800, 'sheets', 350, 450, 200, 13.0674, 80.2376, 'Central Warehouse', 'Egmore, Chennai', 'Chennai', 'Tamil Nadu', 'available'),
('res10000-0000-0000-0000-000000000009', 'ORS Packets', 'medicine', 10000, 'packets', 6000, 4000, 2000, 13.0836, 80.2745, 'GGH Pharmacy', 'Government General Hospital, Chennai', 'Chennai', 'Tamil Nadu', 'available'),
('res10000-0000-0000-0000-000000000010', 'Portable Water Purifiers', 'water', 50, 'units', 12, 38, 10, 13.0674, 80.2376, 'Central Warehouse', 'Egmore, Chennai', 'Chennai', 'Tamil Nadu', 'low_stock'),
('res10000-0000-0000-0000-000000000011', 'Satellite Phones', 'communication', 20, 'phones', 5, 15, 5, 13.0827, 80.2707, 'EOC Office', 'Emergency Operations Center, Chennai', 'Chennai', 'Tamil Nadu', 'low_stock'),
('res10000-0000-0000-0000-000000000012', 'Diesel Fuel', 'fuel', 5000, 'liters', 1200, 3800, 2000, 13.0674, 80.2376, 'Central Warehouse', 'Egmore, Chennai', 'Chennai', 'Tamil Nadu', 'critical'),
('res10000-0000-0000-0000-000000000013', 'Life Jackets', 'rescue_equipment', 200, 'pieces', 45, 155, 50, 13.0827, 80.2707, 'Marina Station', 'Marina Beach, Chennai', 'Chennai', 'Tamil Nadu', 'critical'),
('res10000-0000-0000-0000-000000000014', 'Rope and Harness Sets', 'rescue_equipment', 60, 'sets', 22, 38, 15, 13.0827, 80.2707, 'Marina Station', 'Marina Beach, Chennai', 'Chennai', 'Tamil Nadu', 'available');

-- ─────────────────────────────────────────────────────────────
-- Enhanced Rescue Teams
-- ─────────────────────────────────────────────────────────────
INSERT INTO rescue_teams (id, name, team_type, current_latitude, current_longitude, status, contact_number, member_count, equipment, specialization, current_mission, district, state) VALUES
('t1000000-0000-0000-0000-000000000001', 'NDRF Alpha Team', 'NDRF', 13.0418, 80.2341, 'on_mission', '+911234567001', 12,
 '["hydraulic cutters","lifting bags","search cameras","medical kit"]', 'Urban Search & Rescue',
 'Building collapse rescue at T. Nagar', 'Chennai', 'Tamil Nadu'),

('t1000000-0000-0000-0000-000000000002', 'NDRF Bravo Team', 'NDRF', 13.0063, 80.2574, 'on_mission', '+911234567002', 10,
 '["inflatable boats","life jackets","rope rescue kit"]', 'Flood Rescue',
 'Boat rescue operations at Adyar', 'Chennai', 'Tamil Nadu'),

('t1000000-0000-0000-0000-000000000003', 'SDRF Unit 3', 'SDRF', 12.9249, 80.1000, 'dispatched', '+911234567003', 8,
 '["ambulance","stretchers","oxygen cylinders","defibrillator"]', 'Medical Evacuation',
 'Evacuating dialysis patients from Tambaram', 'Chennai', 'Tamil Nadu'),

('t1000000-0000-0000-0000-000000000004', 'Chennai Fire Brigade Unit 7', 'fire', 13.0067, 80.2206, 'on_mission', '+911234567004', 6,
 '["fire trucks","hazmat suits","gas detectors"]', 'Hazmat Response',
 'Gas leak containment at Guindy Industrial', 'Chennai', 'Tamil Nadu'),

('t1000000-0000-0000-0000-000000000005', 'Navy Rescue Detachment', 'military', 13.0827, 80.2707, 'available', '+911234567005', 15,
 '["helicopters","boats","diving equipment","winch systems"]', 'Maritime & Aerial Rescue',
 NULL, 'Chennai', 'Tamil Nadu'),

('t1000000-0000-0000-0000-000000000006', 'Medical Rapid Response Team', 'medical', 13.0836, 80.2745, 'on_mission', '+911234567006', 8,
 '["mobile ICU","surgical kit","blood bank mobile unit"]', 'Emergency Medicine',
 'Setting up field hospital at Velachery', 'Chennai', 'Tamil Nadu'),

('t1000000-0000-0000-0000-000000000007', 'Volunteer Corps — Anna Nagar', 'volunteer', 13.0850, 80.2101, 'available', '+911234567007', 20,
 '["sandbags","basic tools","first aid","communication radios"]', 'Community Response',
 NULL, 'Chennai', 'Tamil Nadu'),

('t1000000-0000-0000-0000-000000000008', 'SDRF Unit 5', 'SDRF', 13.0382, 80.1569, 'dispatched', '+911234567008', 10,
 '["boats","pumps","generators","searchlights"]', 'Flood Operations',
 'Evacuation operations at Porur Lake', 'Chennai', 'Tamil Nadu')
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Alerts
-- ─────────────────────────────────────────────────────────────
INSERT INTO alerts (id, disaster_id, type, severity, title, message, target_area, latitude, longitude, radius_km, is_active) VALUES
('a1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001',
 'disaster_warning', 'extreme', 'Cyclone Vardha-II — Landfall Warning',
 'Category 4 cyclone expected to make landfall within 6 hours. Wind speeds up to 185 km/h. All residents in coastal areas advised to move to designated shelters immediately.',
 'Chennai', 13.0827, 80.2707, 50, true),

('a1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000001',
 'evacuation_order', 'critical', 'Mandatory Evacuation — Coastal Zones',
 'Mandatory evacuation order for all areas within 2km of coastline. Storm surge of up to 3 meters expected. Move to nearest inland shelter.',
 'Chennai Coastal', 13.0527, 80.2870, 10, true),

('a1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000001',
 'weather_threat', 'critical', 'Extreme Rainfall Warning',
 'IMD has issued red alert for Chennai. Expected rainfall: 200-300mm in next 24 hours. Flash flood risk extremely high in low-lying areas.',
 'Chennai', 13.0827, 80.2707, 30, true),

('a1000000-0000-0000-0000-000000000004', 'd1000000-0000-0000-0000-000000000001',
 'road_closure', 'high', 'OMR Blocked — Thoraipakkam to Sholinganallur',
 'Old Mahabalipuram Road is blocked due to fallen trees and flooding. Use alternative routes via Velachery or Medavakkam.',
 'OMR', 12.9516, 80.2270, 5, true),

('a1000000-0000-0000-0000-000000000005', 'd1000000-0000-0000-0000-000000000001',
 'road_closure', 'high', 'Adyar Bridge Closed',
 'Adyar Bridge closed due to river water levels exceeding danger mark. No vehicular or pedestrian traffic allowed.',
 'Adyar', 13.0063, 80.2574, 3, true),

('a1000000-0000-0000-0000-000000000006', 'd1000000-0000-0000-0000-000000000001',
 'shelter_capacity', 'medium', 'Velachery Relief Camp Nearing Capacity',
 'Chennai Corporation Relief Camp at Velachery is at 85% capacity. Overflow arrangements being made at VGP School.',
 'Velachery', 13.0067, 80.2206, 3, true),

('a1000000-0000-0000-0000-000000000007', 'd1000000-0000-0000-0000-000000000001',
 'resource_shortage', 'critical', 'Critical: Rescue Boats Running Low',
 'Only 8 of 25 rescue boats available. All other boats deployed. Additional boats requested from neighboring districts.',
 'Chennai', 13.0827, 80.2707, 30, true),

('a1000000-0000-0000-0000-000000000008', 'd1000000-0000-0000-0000-000000000001',
 'resource_shortage', 'critical', 'Diesel Fuel Shortage',
 'Diesel reserves at 24% capacity. Generators and emergency vehicles at risk. Priority fuel allocation in effect.',
 'Chennai', 13.0674, 80.2376, 20, true),

('a1000000-0000-0000-0000-000000000009', 'd1000000-0000-0000-0000-000000000001',
 'critical_incident', 'extreme', 'Gas Leak — Guindy Industrial',
 'Chemical gas leak detected at Guindy Industrial Estate. 500m exclusion zone established. Residents advised to close windows and stay indoors.',
 'Guindy', 13.0067, 80.2206, 2, true),

('a1000000-0000-0000-0000-000000000010', 'd1000000-0000-0000-0000-000000000001',
 'info', 'info', 'Emergency Helpline Numbers',
 'NDRF: 011-24363260 | SDMA: 1070 | Police: 100 | Fire: 101 | Ambulance: 108 | Chennai Corp: 1913',
 'Chennai', 13.0827, 80.2707, 50, true);

-- ─────────────────────────────────────────────────────────────
-- Update existing shelters with new fields
-- ─────────────────────────────────────────────────────────────
UPDATE shelters SET food_available = true, water_available = true, medical_available = false, beds_available = 200
  WHERE name LIKE '%Velachery%';
UPDATE shelters SET food_available = true, water_available = true, medical_available = true, beds_available = 800
  WHERE name LIKE '%General Hospital%';
UPDATE shelters SET food_available = false, water_available = false, medical_available = false, beds_available = 0
  WHERE name LIKE '%Open Ground%';
