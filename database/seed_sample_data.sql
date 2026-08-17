-- DisasterSOS India — Illustrative seed data.
-- This is NOT a complete or authoritative historical record. It exists so the app
-- has something to query in local dev. For production, ingest verified records from
-- NDMA, state disaster management authorities, and data.gov.in.

INSERT INTO historical_disasters (disaster_type, state, district, event_date, severity, description, source, latitude, longitude) VALUES
('flood',     'Tamil Nadu',   'Chennai',      '2015-12-01', 'extreme',  'Chennai floods — record rainfall caused severe urban flooding across the city.',                 'illustrative', 13.0827, 80.2707),
('flood',     'Tamil Nadu',   'Chennai',      '2021-11-11', 'high',     'Heavy monsoon rainfall caused significant urban waterlogging and flooding in Chennai.',         'illustrative', 13.0827, 80.2707),
('flood',     'Kerala',       'Ernakulam',    '2018-08-16', 'extreme',  'Kerala floods — among the most severe flooding events the state has experienced in decades.',  'illustrative', 9.9312,  76.2673),
('flood',     'Assam',        'Kamrup',       '2022-06-18', 'high',     'Brahmaputra basin flooding, a recurring annual monsoon pattern affecting Assam.',                'illustrative', 26.1445, 91.7362),
('cyclone',   'West Bengal',  'Kolkata',      '2020-05-20', 'extreme',  'Cyclone Amphan made landfall near West Bengal, one of the strongest storms to hit the Bay of Bengal coast in years.', 'illustrative', 22.5726, 88.3639),
('cyclone',   'Odisha',       'Puri',         '2019-05-03', 'extreme',  'Cyclone Fani made landfall on the Odisha coast.',                                                'illustrative', 19.8135, 85.8312),
('earthquake','Gujarat',      'Kutch',        '2001-01-26', 'extreme',  'Bhuj earthquake, magnitude ~7.7 — one of the most destructive earthquakes in modern Indian history.', 'illustrative', 23.2420, 69.6669),
('earthquake','Uttarakhand',  'Chamoli',      '2021-02-07', 'high',     'A glacial-lake outburst/flash-flood event in the Chamoli district following a rock-ice avalanche.', 'illustrative', 30.4000, 79.5667),
('landslide', 'Uttarakhand',  'Rudraprayag',  '2013-06-16', 'extreme',  'Kedarnath flash floods and landslides during an extreme monsoon cloudburst event.',              'illustrative', 30.7346, 79.0669),
('landslide', 'Kerala',       'Wayanad',      '2024-07-30', 'extreme',  'Major landslides in Wayanad district following intense monsoon rainfall.',                      'illustrative', 11.6854, 76.1320),
('tsunami',   'Tamil Nadu',   'Nagapattinam', '2004-12-26', 'extreme',  'The Indian Ocean tsunami, triggered by an undersea earthquake off Sumatra, struck the Tamil Nadu, Andhra Pradesh and Andaman coastlines.', 'illustrative', 10.7672, 79.8449),
('flood',     'Maharashtra',  'Mumbai',       '2005-07-26', 'extreme',  'Extreme single-day rainfall caused catastrophic flooding across Mumbai.',                        'illustrative', 19.0760, 72.8777);

INSERT INTO shelters (name, type, latitude, longitude, capacity, current_occupancy, contact_number, district, state, status) VALUES
('Chennai Corporation Relief Camp - Velachery',   'relief_camp',    13.0067, 80.2206, 300, 42,  '044-25619300', 'Chennai',    'Tamil Nadu',   'active'),
('Government General Hospital, Chennai',          'hospital',       13.0836, 80.2745, 1200, 0,  '044-25305000', 'Chennai',    'Tamil Nadu',   'active'),
('Anna Nagar Open Ground',                        'open_ground',    13.0850, 80.2101, 2000, 0,  NULL,           'Chennai',    'Tamil Nadu',   'active'),
('Kandivali Relief Camp',                         'relief_camp',    19.2094, 72.8526, 250, 10,  '022-28541100', 'Mumbai',     'Maharashtra',  'active'),
('KEM Hospital, Mumbai',                          'hospital',       19.0002, 72.8416, 1800, 0,  '022-24136051', 'Mumbai',     'Maharashtra',  'active'),
('Guwahati High Ground Shelter - Nabagraha Hills','high_ground',    26.1584, 91.7458, 400, 5,   NULL,           'Kamrup',     'Assam',        'active'),
('Ernakulam Relief Camp - Kaloor',                 'relief_camp',   10.0004, 76.2999, 350, 60,  '0484-2340000', 'Ernakulam',  'Kerala',       'active'),
('Dehradun Police Station - Rajpur Road',          'police_station', 30.3398, 78.0665, NULL, 0,  '0135-2712000', 'Dehradun',   'Uttarakhand',  'active');
