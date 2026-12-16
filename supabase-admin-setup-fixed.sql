-- FIXED Admin Setup - No Infinite Recursion
-- Run this in Supabase SQL Editor AFTER running supabase-schema.sql

-- STEP 1: Drop old problematic policies if they exist
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can update all projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can delete all projects" ON public.projects;

-- STEP 2: Add is_admin column if it doesn't exist
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- STEP 3: Create index for performance
CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON public.profiles(is_admin) WHERE is_admin = true;

-- STEP 4: NO admin policy for profiles table (avoids recursion)
-- Admins use the same "Users can view own profile" policy as regular users
-- To see other users, use Supabase dashboard or create a serverfunction

-- STEP 5: Admin policies for projects (fixed - no recursion)
CREATE POLICY "Admins can view all projects" ON public.projects
  FOR SELECT USING (
    -- Direct subquery - checks is_admin without triggering another policy check
    COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
  );

CREATE POLICY "Admins can update all projects" ON public.projects
  FOR UPDATE USING (
    COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
  );

CREATE POLICY "Admins can delete all projects" ON public.projects
  FOR DELETE USING (
    COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
  );

-- STEP 6: Function to make a user admin
CREATE OR REPLACE FUNCTION make_user_admin(user_email TEXT)
RETURNS TEXT AS $$
DECLARE
  user_id UUID;
BEGIN
  -- Find user by email in auth.users
  SELECT id INTO user_id FROM auth.users WHERE email = user_email;

  IF user_id IS NULL THEN
    RETURN 'Error: User with email ' || user_email || ' not found';
  END IF;

  -- Update profile to admin (bypasses RLS since this is SECURITY DEFINER)
  UPDATE public.profiles SET is_admin = true WHERE id = user_id;

  IF NOT FOUND THEN
    RETURN 'Error: Profile not found for ' || user_email || '. User may need to login first to create profile.';
  END IF;

  RETURN 'Success: ' || user_email || ' is now an admin!';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- STEP 7: Function to remove admin access
CREATE OR REPLACE FUNCTION remove_admin_access(user_email TEXT)
RETURNS TEXT AS $$
DECLARE
  user_id UUID;
BEGIN
  SELECT id INTO user_id FROM auth.users WHERE email = user_email;

  IF user_id IS NULL THEN
    RETURN 'Error: User not found';
  END IF;

  UPDATE public.profiles SET is_admin = false WHERE id = user_id;

  RETURN 'Success: Removed admin access from ' || user_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- DONE!
-- Usage:
-- 1. Make yourself admin: SELECT make_user_admin('ollie@boesenandco.com');
-- 2. Remove admin: SELECT remove_admin_access('someone@example.com');
-- 3. Check who's admin: SELECT email, is_admin FROM public.profiles WHERE is_admin = true;
