-- Verification Script - Run this in Supabase SQL Editor to check tables
-- Copy and paste this to verify your database setup

-- Check if tables exist
SELECT table_name, table_type 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('donors', 'hospitals', 'blood_requests', 'donations', 'notifications', 'admins');

-- Check if enums exist  
SELECT typname, typtype 
FROM pg_type 
WHERE typname IN ('blood_group_enum', 'user_role_enum', 'request_status_enum');

-- Show all public tables
SELECT schemaname, tablename, tableowner 
FROM pg_tables 
WHERE schemaname = 'public';