-- Fix foreign key constraint by making user_id nullable initially
-- Run this in Supabase SQL Editor

-- Make user_id nullable temporarily to avoid foreign key issues
ALTER TABLE public.donors ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.hospitals ALTER COLUMN user_id DROP NOT NULL;

-- Add a trigger to handle user creation
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger AS $$
BEGIN
  -- This function will be called when a new user is inserted into auth.users
  -- We can use this to update our donor/hospital records with the user_id
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Update existing records if any
UPDATE public.donors SET user_id = NULL WHERE user_id IS NOT NULL AND user_id NOT IN (SELECT id FROM auth.users);
UPDATE public.hospitals SET user_id = NULL WHERE user_id IS NOT NULL AND user_id NOT IN (SELECT id FROM auth.users);