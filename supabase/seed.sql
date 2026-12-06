-- CivicSignal Demonstration Seed Data
-- Clearly marked is_demo = TRUE so demonstration records are always distinguishable from live citizen submissions.

-- 1. Core Municipal Departments
INSERT INTO public.departments (id, name, slug, description, sla_hours)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'Road Maintenance', 'road-maintenance', 'Potholes, asphalt resurfacing, sidewalk repairs, and roadway structural hazards.', 24),
  ('11111111-1111-1111-1111-111111111102', 'Solid Waste Management', 'solid-waste-management', 'Illegal dumping, overflowing public bins, missed collection, and street sweeping.', 18),
  ('11111111-1111-1111-1111-111111111103', 'Water Supply & Mains', 'water-supply-mains', 'Burst water mains, hydrant leaks, contamination reports, and pressure failures.', 12),
  ('11111111-1111-1111-1111-111111111104', 'Stormwater & Sewage', 'stormwater-sewage', 'Blocked storm drains, manhole overflows, standing floodwater, and sewer backups.', 16),
  ('11111111-1111-1111-1111-111111111105', 'Street Lighting & Power', 'street-lighting-power', 'Dark corridors, damaged light poles, exposed junction boxes, and signal outages.', 24),
  ('11111111-1111-1111-1111-111111111106', 'Public Infrastructure', 'public-infrastructure', 'Damaged bus shelters, bridges, parks, signage, and municipal buildings.', 72),
  ('11111111-1111-1111-1111-111111111107', 'Public Safety & Traffic', 'public-safety-traffic', 'Downed power lines, open excavations, blind-spot hazards, and urgent roadway obstructions.', 6),
  ('11111111-1111-1111-1111-111111111108', 'General Civic Services', 'general-civic-services', 'Cross-departmental civic requests and unclassified municipal issues.', 48)
ON CONFLICT (slug) DO NOTHING;

-- 2. Demonstration Complaints (is_demo = TRUE)
INSERT INTO public.complaints (
  id, complaint_number, user_id, title, description, category, status, priority,
  severity_score, ai_status, latitude, longitude, address, is_demo, created_at, updated_at
)
VALUES
  (
    '22222222-2222-2222-2222-222222222001',
    'CS-2026-0901',
    NULL,
    'Deep pothole across northbound bus lane',
    'Large crater approximately 1.2 meters wide and 18 cm deep right before the crosswalk. Buses and cyclists are swerving into oncoming traffic.',
    'Roads and potholes',
    'assigned',
    'Critical',
    91,
    'completed',
    37.7749, -122.4194,
    'Market St & 9th St, Civic Center',
    TRUE,
    NOW() - INTERVAL '6 hours',
    NOW() - INTERVAL '4 hours'
  ),
  (
    '22222222-2222-2222-2222-222222222002',
    'CS-2026-0902',
    NULL,
    'Repeated crater near Market & 9th intersection',
    'Another vehicle damaged its front tire in the deep pothole outside the transit stop on Market near 9th Street.',
    'Roads and potholes',
    'under_review',
    'High',
    84,
    'completed',
    37.7751, -122.4191,
    '1245 Market St (near 9th St)',
    TRUE,
    NOW() - INTERVAL '2 hours',
    NOW() - INTERVAL '2 hours'
  ),
  (
    '22222222-2222-2222-2222-222222222003',
    'CS-2026-0903',
    NULL,
    'Pressurized water main leak flooding curb lane',
    'Clean water gushing steadily from a cracked curb valve box, pooling across the bike lane and freezing/slicking the pavement.',
    'Water supply and leakage',
    'in_progress',
    'Critical',
    93,
    'completed',
    37.7815, -122.4112,
    'Geary St & Larkin St, Tenderloin',
    TRUE,
    NOW() - INTERVAL '9 hours',
    NOW() - INTERVAL '1 hour'
  ),
  (
    '22222222-2222-2222-2222-222222222004',
    'CS-2026-0904',
    NULL,
    'Overflowing commercial waste dumpsters blocking alley',
    'Three unemptied bins and loose bagged trash piled 4 feet onto the pedestrian walkway for three days, attracting rodents.',
    'Waste management',
    'submitted',
    'High',
    76,
    'completed',
    37.7648, -122.4218,
    '16th St & Valencia St, Mission',
    TRUE,
    NOW() - INTERVAL '14 hours',
    NOW() - INTERVAL '14 hours'
  ),
  (
    '22222222-2222-2222-2222-222222222005',
    'CS-2026-0905',
    NULL,
    'Five consecutive streetlights out along school corridor',
    'Entire block next to the elementary school pedestrian crossing is pitch black after 6 PM due to a tripped feeder.',
    'Streetlights and electricity',
    'assigned',
    'High',
    82,
    'completed',
    37.7694, -122.4481,
    'Haight St & Stanyan St',
    TRUE,
    NOW() - INTERVAL '28 hours',
    NOW() - INTERVAL '12 hours'
  ),
  (
    '22222222-2222-2222-2222-222222222006',
    'CS-2026-0906',
    NULL,
    'Clogged storm drain causing intersection ponding',
    'Debris and sediment completely sealed the catch basin grate. Standing water extends 8 meters into the right turn lane.',
    'Drainage and sewage',
    'resolved',
    'Medium',
    63,
    'completed',
    37.7897, -122.4014,
    'Montgomery St & Columbus Ave',
    TRUE,
    NOW() - INTERVAL '4 days',
    NOW() - INTERVAL '18 hours'
  ),
  (
    '22222222-2222-2222-2222-222222222007',
    'CS-2026-0907',
    NULL,
    'Exposed utility trench without reflective barriers',
    'Utility crew left a 1.5m excavation partially uncovered near the sidewalk ramp with knocked-over cones.',
    'Public safety',
    'under_review',
    'Critical',
    95,
    'completed',
    37.7786, -122.3958,
    '4th St & Townsend St, SoMa',
    TRUE,
    NOW() - INTERVAL '3 hours',
    NOW() - INTERVAL '2 hours'
  ),
  (
    '22222222-2222-2222-2222-222222222008',
    'CS-2026-0908',
    NULL,
    'Shattered transit shelter glass panel',
    'Tempered glass panel on the eastbound bus shelter is cracked and shedding fragments onto the waiting bench.',
    'Public infrastructure',
    'resolved',
    'Medium',
    58,
    'completed',
    37.7852, -122.4328,
    'Fillmore St & Sutter St',
    TRUE,
    NOW() - INTERVAL '6 days',
    NOW() - INTERVAL '2 days'
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Demonstration AI Analyses
INSERT INTO public.ai_analyses (
  complaint_id, detected_category, detected_issue, severity_score, priority,
  recommended_department, confidence, uncertainty_note, explanation, recommended_action, model_name
)
VALUES
  (
    '22222222-2222-2222-2222-222222222001',
    'Roads and potholes',
    'Severe arterial lane pothole',
    91,
    'Critical',
    'Road Maintenance',
    0.94,
    'Estimated from citizen report and context; physical depth requires field measurement.',
    'Deep pavement failure in an active transit lane forces sudden swerving near a crosswalk, creating acute collision risk.',
    'Dispatch emergency cold-patch crew and install temporary warning cones within 6 hours.',
    'demo-seed-v1'
  ),
  (
    '22222222-2222-2222-2222-222222222002',
    'Roads and potholes',
    'Artillery lane pothole (possible duplicate)',
    84,
    'High',
    'Road Maintenance',
    0.89,
    'High spatial proximity to CS-2026-0901 suggests same underlying road defect.',
    'Tire damage reported in immediate vicinity of existing Market & 9th pothole cluster.',
    'Link with CS-2026-0901 and prioritize single consolidated repair crew.',
    'demo-seed-v1'
  ),
  (
    '22222222-2222-2222-2222-222222222003',
    'Water supply and leakage',
    'Active pressurized main leak',
    93,
    'Critical',
    'Water Supply & Mains',
    0.91,
    'Subsurface valve source cannot be confirmed until pressure isolation check.',
    'Continuous high-volume water discharge indicates pressurized distribution failure and undermines pavement sub-base.',
    'Dispatch Water Mains isolation unit and inspect valve chamber immediately.',
    'demo-seed-v1'
  ),
  (
    '22222222-2222-2222-2222-222222222004',
    'Waste management',
    'Multi-day waste accumulation',
    76,
    'High',
    'Solid Waste Management',
    0.88,
    'Sanitation hazard estimate based on description of multi-day overflow.',
    'Sidewalk obstruction and vector attraction create public health and accessibility concerns.',
    'Schedule priority sanitation pickup and issue commercial bin compliance notice.',
    'demo-seed-v1'
  ),
  (
    '22222222-2222-2222-2222-222222222005',
    'Streetlights and electricity',
    'Corridor streetlight circuit outage',
    82,
    'High',
    'Street Lighting & Power',
    0.90,
    'Electrical root cause (feeder vs fixture) requires bucket truck diagnostics.',
    'Multi-fixture outage adjacent to school crossing significantly elevates nighttime pedestrian vulnerability.',
    'Assign electrical crew to inspect circuit breaker and photo-control relay.',
    'demo-seed-v1'
  ),
  (
    '22222222-2222-2222-2222-222222222006',
    'Drainage and sewage',
    'Blocked stormwater catch basin',
    63,
    'Medium',
    'Stormwater & Sewage',
    0.85,
    'Moderate flood risk assuming dry forecast; escalates under rain.',
    'Surface ponding encroaches into turn lane and increases hydroplaning risk.',
    'Clear catch basin grate and flush lateral storm line.',
    'demo-seed-v1'
  ),
  (
    '22222222-2222-2222-2222-222222222007',
    'Public safety',
    'Unsecured pedestrian trench hazard',
    95,
    'Critical',
    'Public Safety & Traffic',
    0.93,
    'Immediate visual barricade inspection recommended.',
    'Unprotected excavation adjacent to ADA curb ramp poses severe fall and vehicle entrapment risk.',
    'Deploy immediate traffic safety officer to secure perimeter and cite contractor.',
    'demo-seed-v1'
  ),
  (
    '22222222-2222-2222-2222-222222222008',
    'Public infrastructure',
    'Damaged transit shelter glazing',
    58,
    'Medium',
    'Public Infrastructure',
    0.86,
    'Glass integrity verified during field sweep.',
    'Broken safety glass near seating area presents laceration hazard to commuters.',
    'Sweep debris and replace tempered glass panel.',
    'demo-seed-v1'
  )
ON CONFLICT DO NOTHING;

-- 4. Demonstration Duplicate Link
INSERT INTO public.duplicate_links (
  complaint_id, related_complaint_id, similarity_score, distance_meters, reason, review_status
)
VALUES (
  '22222222-2222-2222-2222-222222222002',
  '22222222-2222-2222-2222-222222222001',
  0.89,
  34.5,
  '34.5m geographic proximity, matching category (Roads and potholes), reported within 4 hours, shared keywords: pothole, market, 9th.',
  'pending'
)
ON CONFLICT DO NOTHING;

-- 5. Demonstration Assignments
INSERT INTO public.complaint_assignments (complaint_id, department_id, notes)
VALUES
  ('22222222-2222-2222-2222-222222222001', '11111111-1111-1111-1111-111111111101', 'Emergency asphalt crew dispatched'),
  ('22222222-2222-2222-2222-222222222003', '11111111-1111-1111-1111-111111111103', 'Valve isolation team en route'),
  ('22222222-2222-2222-2222-222222222005', '11111111-1111-1111-1111-111111111105', 'Assigned to night electrical maintenance'),
  ('22222222-2222-2222-2222-222222222006', '11111111-1111-1111-1111-111111111104', 'Vactor truck cleared basin'),
  ('22222222-2222-2222-2222-222222222008', '11111111-1111-1111-1111-111111111106', 'Glazing crew completed replacement')
ON CONFLICT DO NOTHING;

-- 6. Demonstration Status History
INSERT INTO public.status_history (complaint_id, previous_status, new_status, notes, created_at)
VALUES
  ('22222222-2222-2222-2222-222222222001', NULL, 'submitted', 'Initial citizen report received (Sample Data)', NOW() - INTERVAL '6 hours'),
  ('22222222-2222-2222-2222-222222222001', 'submitted', 'assigned', 'Assigned to Road Maintenance due to Critical score 91', NOW() - INTERVAL '4 hours'),
  ('22222222-2222-2222-2222-222222222002', NULL, 'submitted', 'Initial citizen report received (Sample Data)', NOW() - INTERVAL '2 hours'),
  ('22222222-2222-2222-2222-222222222002', 'submitted', 'under_review', 'Flagged as spatial duplicate candidate with CS-2026-0901', NOW() - INTERVAL '2 hours'),
  ('22222222-2222-2222-2222-222222222003', NULL, 'submitted', 'Initial citizen report received (Sample Data)', NOW() - INTERVAL '9 hours'),
  ('22222222-2222-2222-2222-222222222003', 'submitted', 'in_progress', 'Water Supply & Mains isolation unit on site', NOW() - INTERVAL '1 hour'),
  ('22222222-2222-2222-2222-222222222004', NULL, 'submitted', 'Initial citizen report received (Sample Data)', NOW() - INTERVAL '14 hours'),
  ('22222222-2222-2222-2222-222222222005', NULL, 'submitted', 'Initial citizen report received (Sample Data)', NOW() - INTERVAL '28 hours'),
  ('22222222-2222-2222-2222-222222222005', 'submitted', 'assigned', 'Routed to Street Lighting & Power night crew', NOW() - INTERVAL '12 hours'),
  ('22222222-2222-2222-2222-222222222007', NULL, 'submitted', 'Initial citizen report received (Sample Data)', NOW() - INTERVAL '3 hours'),
  ('22222222-2222-2222-2222-222222222007', 'submitted', 'under_review', 'Escalated to Public Safety & Traffic for barricade check', NOW() - INTERVAL '2 hours'),
  ('22222222-2222-2222-2222-222222222006', NULL, 'submitted', 'Initial citizen report received (Sample Data)', NOW() - INTERVAL '4 days'),
  ('22222222-2222-2222-2222-222222222006', 'submitted', 'assigned', 'Routed to Stormwater & Sewage', NOW() - INTERVAL '3 days'),
  ('22222222-2222-2222-2222-222222222006', 'assigned', 'resolved', 'Catch basin cleared and drainage flow verified', NOW() - INTERVAL '18 hours'),
  ('22222222-2222-2222-2222-222222222008', NULL, 'submitted', 'Initial citizen report received (Sample Data)', NOW() - INTERVAL '6 days'),
  ('22222222-2222-2222-2222-222222222008', 'submitted', 'resolved', 'Shelter glass panel replaced and area swept', NOW() - INTERVAL '2 days')
ON CONFLICT DO NOTHING;
