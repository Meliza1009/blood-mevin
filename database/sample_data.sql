-- Sample Data for Blood Bridge
-- Run this after the schema.sql to populate the database with test data

-- Note: You'll need to create actual auth users in Supabase Auth first
-- This script assumes you have created users and know their UUIDs

-- Sample donors data
-- Replace the user_id values with actual auth user IDs from your Supabase project
INSERT INTO donors (user_id, name, email, phone, blood_group, city, state, availability, total_donations) VALUES
('11111111-1111-1111-1111-111111111111', 'John Doe', 'john.doe@example.com', '+1234567890', 'O+', 'New York', 'NY', true, 5),
('22222222-2222-2222-2222-222222222222', 'Jane Smith', 'jane.smith@example.com', '+1234567891', 'A+', 'Los Angeles', 'CA', true, 3),
('33333333-3333-3333-3333-333333333333', 'Mike Johnson', 'mike.johnson@example.com', '+1234567892', 'B+', 'Chicago', 'IL', false, 2),
('44444444-4444-4444-4444-444444444444', 'Emily Brown', 'emily.brown@example.com', '+1234567893', 'AB-', 'Houston', 'TX', true, 7),
('55555555-5555-5555-5555-555555555555', 'David Wilson', 'david.wilson@example.com', '+1234567894', 'O-', 'Phoenix', 'AZ', true, 12);

-- Sample hospitals data
INSERT INTO hospitals (user_id, name, email, phone, registration_number, address, city, state, verified) VALUES
('66666666-6666-6666-6666-666666666666', 'City General Hospital', 'admin@citygeneral.com', '+1555000001', 'HOS001', '123 Medical Center Dr', 'New York', 'NY', true),
('77777777-7777-7777-7777-777777777777', 'St. Mary Medical Center', 'contact@stmary.com', '+1555000002', 'HOS002', '456 Healthcare Blvd', 'Los Angeles', 'CA', true),
('88888888-8888-8888-8888-888888888888', 'Metro Emergency Hospital', 'info@metroemergency.com', '+1555000003', 'HOS003', '789 Emergency Ave', 'Chicago', 'IL', false),
('99999999-9999-9999-9999-999999999999', 'Regional Blood Center', 'bloodcenter@regional.com', '+1555000004', 'HOS004', '321 Blood Bank St', 'Houston', 'TX', true);

-- Sample admins data
INSERT INTO admins (user_id, username, name, email, permissions) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'admin', 'System Administrator', 'admin@bloodbridge.com', ARRAY['manage_hospitals', 'view_analytics', 'manage_users']);

-- Sample blood requests
INSERT INTO blood_requests (hospital_id, blood_group, units_needed, urgency_level, patient_name, medical_condition, notes, required_by, status) VALUES
((SELECT id FROM hospitals WHERE name = 'City General Hospital'), 'O+', 3, 'high', 'Emergency Patient 1', 'Severe accident trauma', 'Urgent surgery required', NOW() + INTERVAL '6 hours', 'active'),
((SELECT id FROM hospitals WHERE name = 'St. Mary Medical Center'), 'A+', 2, 'medium', 'Sarah Connor', 'Scheduled surgery', 'Elective procedure next week', NOW() + INTERVAL '3 days', 'active'),
((SELECT id FROM hospitals WHERE name = 'Regional Blood Center'), 'B+', 5, 'critical', 'Emergency Case', 'Multiple trauma', 'Critical condition, immediate need', NOW() + INTERVAL '2 hours', 'active'),
((SELECT id FROM hospitals WHERE name = 'City General Hospital'), 'AB-', 1, 'low', 'John Patient', 'Routine procedure', 'Scheduled for next month', NOW() + INTERVAL '2 weeks', 'pending');

-- Sample donations (scheduled and completed)
INSERT INTO donations (donor_id, request_id, hospital_id, units_donated, donation_date, notes, status) VALUES
((SELECT id FROM donors WHERE name = 'John Doe'), 
 (SELECT id FROM blood_requests WHERE patient_name = 'Emergency Patient 1'), 
 (SELECT id FROM hospitals WHERE name = 'City General Hospital'), 
 2, NOW() + INTERVAL '2 hours', 'Available immediately', 'scheduled'),
((SELECT id FROM donors WHERE name = 'Emily Brown'), 
 (SELECT id FROM blood_requests WHERE patient_name = 'Sarah Connor'), 
 (SELECT id FROM hospitals WHERE name = 'St. Mary Medical Center'), 
 1, NOW() - INTERVAL '2 days', 'Completed donation', 'completed');

-- Sample notifications
INSERT INTO notifications (user_id, user_role, title, message, type, read, data) VALUES
('11111111-1111-1111-1111-111111111111', 'donor', 'New Blood Request', 'Urgent O+ blood needed at City General Hospital', 'blood_request', false, '{"request_id": "1", "urgency": "high"}'),
('22222222-2222-2222-2222-222222222222', 'donor', 'Thank You!', 'Thank you for your recent blood donation. You saved lives!', 'system', true, '{}'),
('66666666-6666-6666-6666-666666666666', 'hospital', 'Donor Response', 'A donor has accepted your blood request for O+ blood', 'donation_confirmed', false, '{"donation_id": "1"}'),
('88888888-8888-8888-8888-888888888888', 'hospital', 'Account Status', 'Your hospital account is pending verification', 'system', false, '{}');

-- Update some donors with last donation dates
UPDATE donors SET last_donation_date = NOW() - INTERVAL '45 days' WHERE name = 'John Doe';
UPDATE donors SET last_donation_date = NOW() - INTERVAL '30 days' WHERE name = 'Jane Smith';
UPDATE donors SET last_donation_date = NOW() - INTERVAL '90 days' WHERE name = 'Emily Brown';

-- Create a few more blood requests with different statuses
INSERT INTO blood_requests (hospital_id, blood_group, units_needed, urgency_level, patient_name, medical_condition, notes, required_by, status) VALUES
((SELECT id FROM hospitals WHERE name = 'City General Hospital'), 'O-', 4, 'critical', 'Critical Patient', 'Massive bleeding', 'Life-threatening emergency', NOW() + INTERVAL '1 hour', 'active'),
((SELECT id FROM hospitals WHERE name = 'St. Mary Medical Center'), 'A-', 2, 'medium', 'Routine Surgery', 'Planned operation', 'Next week surgery', NOW() + INTERVAL '5 days', 'active');

COMMIT;