-- Add admin role support to MessageStack
-- Run this AFTER running supabase-schema.sql

-- Add is_admin column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- Create admin policy - admins can see all profiles
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Admin policy for projects - admins can see all projects
CREATE POLICY "Admins can view all projects" ON public.projects
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Admin policy for projects - admins can modify all projects
CREATE POLICY "Admins can update all projects" ON public.projects
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can delete all projects" ON public.projects
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Function to set a user as admin (run manually for admin users)
-- Usage: SELECT make_user_admin('user-email@example.com');
CREATE OR REPLACE FUNCTION make_user_admin(user_email TEXT)
RETURNS TEXT AS $$
DECLARE
  user_id UUID;
BEGIN
  -- Find user by email
  SELECT id INTO user_id FROM auth.users WHERE email = user_email;

  IF user_id IS NULL THEN
    RETURN 'Error: User not found';
  END IF;

  -- Update profile to admin
  UPDATE public.profiles SET is_admin = true WHERE id = user_id;

  RETURN 'Success: ' || user_email || ' is now an admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Instructions:
-- 1. First create your admin user account through the app signup
-- 2. Then run: SELECT make_user_admin('your-email@example.com');
-- 3. Refresh your session and you'll have admin access
