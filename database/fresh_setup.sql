-- FRESH BLOOD BRIDGE DATABASE SETUP
-- Delete this line and run everything below in Supabase SQL Editor

-- First, clean up any partial setup
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.donations CASCADE;
DROP TABLE IF EXISTS public.blood_requests CASCADE;
DROP TABLE IF EXISTS public.admins CASCADE;
DROP TABLE IF EXISTS public.hospitals CASCADE;
DROP TABLE IF EXISTS public.donors CASCADE;

-- Drop custom types if they exist
DROP TYPE IF EXISTS notification_type_enum CASCADE;
DROP TYPE IF EXISTS donation_status_enum CASCADE;
DROP TYPE IF EXISTS urgency_level_enum CASCADE;
DROP TYPE IF EXISTS request_status_enum CASCADE;
DROP TYPE IF EXISTS user_role_enum CASCADE;
DROP TYPE IF EXISTS blood_group_enum CASCADE;

-- Now create everything fresh
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enums
CREATE TYPE blood_group_enum AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
CREATE TYPE user_role_enum AS ENUM ('donor', 'hospital', 'admin');
CREATE TYPE request_status_enum AS ENUM ('pending', 'active', 'fulfilled', 'cancelled', 'expired');
CREATE TYPE urgency_level_enum AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE donation_status_enum AS ENUM ('scheduled', 'completed', 'cancelled');
CREATE TYPE notification_type_enum AS ENUM ('blood_request', 'donation_confirmed', 'hospital_approved', 'system', 'reminder');

-- Create donors table
CREATE TABLE public.donors (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    blood_group blood_group_enum NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100),
    availability BOOLEAN DEFAULT true,
    last_donation_date DATE,
    total_donations INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create hospitals table
CREATE TABLE public.hospitals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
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

-- Create blood_requests table
CREATE TABLE public.blood_requests (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE,
    blood_group blood_group_enum NOT NULL,
    units_needed INTEGER NOT NULL CHECK (units_needed > 0),
    urgency_level urgency_level_enum NOT NULL DEFAULT 'medium',
    patient_name VARCHAR(255),
    medical_condition TEXT,
    notes TEXT,
    required_by TIMESTAMP WITH TIME ZONE NOT NULL,
    status request_status_enum NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create donations table
CREATE TABLE public.donations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    donor_id UUID REFERENCES public.donors(id) ON DELETE CASCADE,
    request_id UUID REFERENCES public.blood_requests(id) ON DELETE CASCADE,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE,
    units_donated INTEGER NOT NULL CHECK (units_donated > 0),
    donation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT,
    status donation_status_enum NOT NULL DEFAULT 'scheduled',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE public.notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    user_role user_role_enum NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type notification_type_enum NOT NULL,
    data JSONB,
    read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create admins table
CREATE TABLE public.admins (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    permissions TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blood_requests ENABLE ROLS LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

-- Create basic policies
CREATE POLICY "Enable read access for all users" ON public.donors FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON public.donors FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for users based on user_id" ON public.donors FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Enable read access for all users" ON public.hospitals FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON public.hospitals FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for users based on user_id" ON public.hospitals FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Enable read access for all users" ON public.blood_requests FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON public.blood_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON public.blood_requests FOR UPDATE USING (true);

CREATE POLICY "Enable read access for all users" ON public.donations FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON public.donations FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable read access for all users" ON public.notifications FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON public.notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for users based on user_id" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Enable read access for all users" ON public.admins FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON public.admins FOR INSERT WITH CHECK (true);

-- Create indexes
CREATE INDEX idx_donors_user_id ON public.donors(user_id);
CREATE INDEX idx_hospitals_user_id ON public.hospitals(user_id);
CREATE INDEX idx_blood_requests_hospital_id ON public.blood_requests(hospital_id);
CREATE INDEX idx_donations_donor_id ON public.donations(donor_id);
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);