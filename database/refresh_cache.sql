-- FORCE SCHEMA CACHE REFRESH
-- Run this in Supabase SQL Editor to force refresh the schema cache

-- Refresh the schema cache
REFRESH MATERIALIZED VIEW IF EXISTS pg_catalog.pg_matviews;

-- Verify tables exist with explicit schema
SELECT 
    schemaname, 
    tablename, 
    tableowner,
    hasindexes,
    hasrules,
    hastriggers
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;

-- Check table permissions
SELECT 
    table_schema,
    table_name,
    privilege_type
FROM information_schema.table_privileges 
WHERE table_schema = 'public' 
AND grantee = 'postgres'
ORDER BY table_name;