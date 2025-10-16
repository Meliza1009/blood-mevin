-- Blood Bridge Database Schema
-- Run this in Supabase SQL Editor to create the required tables

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable Row Level Security
SET session_replication_role = replica;

-- Create custom types for enums
CREATE TYPE blood_group_enum AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
CREATE TYPE user_role_enum AS ENUM ('donor', 'hospital', 'admin');
CREATE TYPE request_status_enum AS ENUM ('pending', 'active', 'fulfilled', 'cancelled', 'expired');
CREATE TYPE urgency_level_enum AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE donation_status_enum AS ENUM ('scheduled', 'completed', 'cancelled');
CREATE TYPE notification_type_enum AS ENUM ('blood_request', 'donation_confirmed', 'hospital_approved', 'system', 'reminder');

-- Create donors table
CREATE TABLE donors (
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
CREATE TABLE hospitals (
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
CREATE TABLE blood_requests (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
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
CREATE TABLE donations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  donor_id UUID REFERENCES donors(id) ON DELETE CASCADE,
  request_id UUID REFERENCES blood_requests(id) ON DELETE CASCADE,
  hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
  units_donated INTEGER NOT NULL CHECK (units_donated > 0),
  donation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  status donation_status_enum NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create admins table
CREATE TABLE admins (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  username VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  permissions TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE notifications (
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

-- Create indexes for better performance
CREATE INDEX idx_donors_user_id ON donors(user_id);
CREATE INDEX idx_donors_blood_group ON donors(blood_group);
CREATE INDEX idx_donors_availability ON donors(availability);
CREATE INDEX idx_donors_city ON donors(city);

CREATE INDEX idx_hospitals_user_id ON hospitals(user_id);
CREATE INDEX idx_hospitals_verified ON hospitals(verified);
CREATE INDEX idx_hospitals_city ON hospitals(city);

CREATE INDEX idx_blood_requests_hospital_id ON blood_requests(hospital_id);
CREATE INDEX idx_blood_requests_blood_group ON blood_requests(blood_group);
CREATE INDEX idx_blood_requests_status ON blood_requests(status);
CREATE INDEX idx_blood_requests_urgency ON blood_requests(urgency_level);
CREATE INDEX idx_blood_requests_created_at ON blood_requests(created_at);

CREATE INDEX idx_donations_donor_id ON donations(donor_id);
CREATE INDEX idx_donations_request_id ON donations(request_id);
CREATE INDEX idx_donations_status ON donations(status);
CREATE INDEX idx_donations_date ON donations(donation_date);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_donors_updated_at BEFORE UPDATE ON donors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hospitals_updated_at BEFORE UPDATE ON hospitals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_blood_requests_updated_at BEFORE UPDATE ON blood_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admins_updated_at BEFORE UPDATE ON admins
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies

-- Enable RLS on all tables
ALTER TABLE donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE blood_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Donors policies
CREATE POLICY "Donors can view their own profile" ON donors
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Donors can update their own profile" ON donors
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Anyone can create donor profile" ON donors
    FOR INSERT WITH CHECK (true);

-- Hospitals policies
CREATE POLICY "Hospitals can view their own profile" ON hospitals
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Hospitals can update their own profile" ON hospitals
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Anyone can create hospital profile" ON hospitals
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can view all hospitals" ON hospitals
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM admins 
            WHERE user_id = auth.uid()
        )
    );

-- Blood requests policies
CREATE POLICY "Verified hospitals can create blood requests" ON blood_requests
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM hospitals 
            WHERE id = hospital_id 
            AND user_id = auth.uid() 
            AND verified = true
        )
    );

CREATE POLICY "Hospitals can view their own blood requests" ON blood_requests
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM hospitals 
            WHERE id = hospital_id 
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Hospitals can update their own blood requests" ON blood_requests
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM hospitals 
            WHERE id = hospital_id 
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Donors can view active blood requests" ON blood_requests
    FOR SELECT USING (
        status = 'active' AND 
        EXISTS (
            SELECT 1 FROM donors 
            WHERE user_id = auth.uid()
        )
    );

-- Donations policies
CREATE POLICY "Donors can create donations" ON donations
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM donors 
            WHERE id = donor_id 
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Donors can view their own donations" ON donations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM donors 
            WHERE id = donor_id 
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Hospitals can view donations for their requests" ON donations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM hospitals 
            WHERE id = hospital_id 
            AND user_id = auth.uid()
        )
    );

-- Notifications policies
CREATE POLICY "Users can view their own notifications" ON notifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON notifications
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications" ON notifications
    FOR INSERT WITH CHECK (true);

-- Admins policies
CREATE POLICY "Admins can view their own profile" ON admins
    FOR SELECT USING (auth.uid() = user_id);

-- Functions for real-time notifications
CREATE OR REPLACE FUNCTION notify_matching_donors()
RETURNS TRIGGER AS $$
BEGIN
    -- This function will be called when a new blood request is created
    -- It could trigger notifications to matching donors
    PERFORM pg_notify(
        'blood_request_created',
        json_build_object(
            'request_id', NEW.id,
            'blood_group', NEW.blood_group,
            'urgency_level', NEW.urgency_level,
            'hospital_id', NEW.hospital_id
        )::text
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for blood request notifications
CREATE TRIGGER blood_request_notification_trigger
    AFTER INSERT ON blood_requests
    FOR EACH ROW
    EXECUTE FUNCTION notify_matching_donors();

-- Insert sample admin user (optional)
-- You'll need to create this user in Supabase Auth first
-- INSERT INTO admins (user_id, username, name, email, permissions) 
-- VALUES (
--     'your-admin-user-id-here',
--     'admin',
--     'System Administrator',
--     'admin@bloodbridge.com',
--     ARRAY['manage_hospitals', 'view_analytics', 'manage_users']
-- );

-- Create a function to automatically set user role in auth.users metadata
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  -- This function can be used to automatically handle new user creation
  -- For now, we'll just return the new record
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- You can create a trigger to automatically handle new users if needed
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

COMMIT;