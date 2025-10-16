-- COMPLETE FRESH RESET AND SETUP
-- Run this ENTIRE script in Supabase SQL Editor

-- Step 1: Drop everything to start fresh
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.donations CASCADE;  
DROP TABLE IF EXISTS public.blood_requests CASCADE;
DROP TABLE IF EXISTS public.admins CASCADE;
DROP TABLE IF EXISTS public.hospitals CASCADE;
DROP TABLE IF EXISTS public.donors CASCADE;

-- Drop all custom types
DROP TYPE IF EXISTS notification_type_enum CASCADE;
DROP TYPE IF EXISTS donation_status_enum CASCADE;
DROP TYPE IF EXISTS urgency_level_enum CASCADE;
DROP TYPE IF EXISTS request_status_enum CASCADE;
DROP TYPE IF EXISTS user_role_enum CASCADE;
DROP TYPE IF EXISTS blood_group_enum CASCADE;

-- Step 2: Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Step 3: Create all enums
CREATE TYPE public.blood_group_enum AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
CREATE TYPE public.user_role_enum AS ENUM ('donor', 'hospital', 'admin');
CREATE TYPE public.request_status_enum AS ENUM ('pending', 'active', 'fulfilled', 'cancelled', 'expired');
CREATE TYPE public.urgency_level_enum AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE public.donation_status_enum AS ENUM ('scheduled', 'completed', 'cancelled');
CREATE TYPE public.notification_type_enum AS ENUM ('blood_request', 'donation_confirmed', 'hospital_approved', 'system', 'reminder');

-- Step 4: Create tables with explicit public schema

-- Donors table
CREATE TABLE public.donors (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    blood_group public.blood_group_enum NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100),
    availability BOOLEAN DEFAULT true,
    last_donation_date DATE,
    total_donations INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Hospitals table
CREATE TABLE public.hospitals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    registration_number VARCHAR(100) UNIQUE NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    verified BOOLEAN DEFAULT false,
    license_document_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Blood requests table
CREATE TABLE public.blood_requests (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE,
    blood_group public.blood_group_enum NOT NULL,
    units_needed INTEGER NOT NULL CHECK (units_needed > 0),
    urgency_level public.urgency_level_enum NOT NULL DEFAULT 'medium',
    patient_name VARCHAR(255),
    medical_condition TEXT,
    notes TEXT,
    required_by TIMESTAMP WITH TIME ZONE NOT NULL,
    status public.request_status_enum NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Donations table
CREATE TABLE public.donations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    donor_id UUID REFERENCES public.donors(id) ON DELETE CASCADE,
    request_id UUID REFERENCES public.blood_requests(id) ON DELETE CASCADE,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE,
    units_donated INTEGER NOT NULL CHECK (units_donated > 0),
    donation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT,
    status public.donation_status_enum NOT NULL DEFAULT 'scheduled',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications table
CREATE TABLE public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    user_role public.user_role_enum NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type public.notification_type_enum NOT NULL,
    data JSONB,
    read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Admins table
CREATE TABLE public.admins (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    permissions TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 5: Set table ownership to postgres
ALTER TABLE public.donors OWNER TO postgres;
ALTER TABLE public.hospitals OWNER TO postgres;
ALTER TABLE public.blood_requests OWNER TO postgres;
ALTER TABLE public.donations OWNER TO postgres;
ALTER TABLE public.notifications OWNER TO postgres;
ALTER TABLE public.admins OWNER TO postgres;

-- Step 6: Grant all permissions
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;

-- Step 7: Enable RLS but with permissive policies for now
ALTER TABLE public.donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blood_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

-- Permissive policies for testing
CREATE POLICY "Allow all for donors" ON public.donors FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for hospitals" ON public.hospitals FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for blood_requests" ON public.blood_requests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for donations" ON public.donations FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for admins" ON public.admins FOR ALL USING (true) WITH CHECK (true);

-- Step 8: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_donors_user_id ON public.donors(user_id);
CREATE INDEX IF NOT EXISTS idx_donors_email ON public.donors(email);
CREATE INDEX IF NOT EXISTS idx_donors_blood_group ON public.donors(blood_group);

CREATE INDEX IF NOT EXISTS idx_hospitals_user_id ON public.hospitals(user_id);
CREATE INDEX IF NOT EXISTS idx_hospitals_email ON public.hospitals(email);

CREATE INDEX IF NOT EXISTS idx_blood_requests_hospital_id ON public.blood_requests(hospital_id);
CREATE INDEX IF NOT EXISTS idx_blood_requests_blood_group ON public.blood_requests(blood_group);
CREATE INDEX IF NOT EXISTS idx_blood_requests_status ON public.blood_requests(status);

-- Step 9: Force schema cache refresh
ANALYZE;

-- Step 10: Verify everything was created
SELECT 
    'Tables Created:' as info,
    string_agg(tablename, ', ') as tables
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('donors', 'hospitals', 'blood_requests', 'donations', 'notifications', 'admins');

COMMIT;