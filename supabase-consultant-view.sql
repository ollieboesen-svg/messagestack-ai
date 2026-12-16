-- ============================================================================
-- MessageStack — Consultant / Admin View setup
-- Run this ONCE in your Supabase SQL Editor (after supabase-schema.sql).
-- It lets an admin (consultant) see all clients and their projects/work.
-- It is safe to re-run (idempotent).
-- ============================================================================

-- 1. Ensure the is_admin flag exists on profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON public.profiles(is_admin) WHERE is_admin = true;

-- Helper expression used everywhere: is the CURRENT user an admin?
-- We use a direct scalar subquery (no recursion) so it is safe inside policies
-- on OTHER tables. We deliberately do NOT add an admin policy on `profiles`
-- itself (that would recurse) — admins read profiles via the RPC below.

-- 2. Admin READ access to every project + feature table
--    (owners keep their existing policies; these ADD admin read on top)

-- Projects
DROP POLICY IF EXISTS "Admins can view all projects" ON public.projects;
CREATE POLICY "Admins can view all projects" ON public.projects
  FOR SELECT USING (
    COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
  );

-- Research data
DROP POLICY IF EXISTS "Admins can view all research" ON public.research_data;
CREATE POLICY "Admins can view all research" ON public.research_data
  FOR SELECT USING (
    COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
  );

-- Strategy data
DROP POLICY IF EXISTS "Admins can view all strategy" ON public.strategy_data;
CREATE POLICY "Admins can view all strategy" ON public.strategy_data
  FOR SELECT USING (
    COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
  );

-- Message frameworks
DROP POLICY IF EXISTS "Admins can view all frameworks" ON public.message_frameworks;
CREATE POLICY "Admins can view all frameworks" ON public.message_frameworks
  FOR SELECT USING (
    COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
  );

-- Generated copy
DROP POLICY IF EXISTS "Admins can view all copy" ON public.generated_copy;
CREATE POLICY "Admins can view all copy" ON public.generated_copy
  FOR SELECT USING (
    COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
  );

-- Survey responses (if the table exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'survey_responses') THEN
    DROP POLICY IF EXISTS "Admins can view all responses" ON public.survey_responses;
    CREATE POLICY "Admins can view all responses" ON public.survey_responses
      FOR SELECT USING (
        COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
      );
  END IF;
END $$;

-- 3. RPC: list all clients (profiles). SECURITY DEFINER bypasses RLS, but we
--    guard it so ONLY admins can call it. This avoids profiles-policy recursion.
CREATE OR REPLACE FUNCTION public.admin_list_clients()
RETURNS TABLE (
  id UUID,
  email TEXT,
  full_name TEXT,
  company TEXT,
  job_title TEXT,
  user_type TEXT,
  is_admin BOOLEAN,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT COALESCE((SELECT p.is_admin FROM public.profiles p WHERE p.id = auth.uid() LIMIT 1), false) THEN
    RAISE EXCEPTION 'Access denied: admin privileges required';
  END IF;

  RETURN QUERY
  SELECT p.id, p.email, p.full_name, p.company, p.job_title, p.user_type, p.is_admin, p.created_at
  FROM public.profiles p
  ORDER BY p.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_list_clients() TO authenticated;

-- 4. Convenience: make a user an admin by email (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.make_user_admin(user_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_id UUID;
BEGIN
  SELECT id INTO target_id FROM auth.users WHERE email = user_email;
  IF target_id IS NULL THEN
    RETURN 'Error: no user with email ' || user_email;
  END IF;
  UPDATE public.profiles SET is_admin = true, user_type = 'consultant' WHERE id = target_id;
  IF NOT FOUND THEN
    RETURN 'Error: profile not found. The user must sign in once first.';
  END IF;
  RETURN 'Success: ' || user_email || ' is now an admin/consultant.';
END;
$$;

-- ============================================================================
-- HOW TO USE
-- 1. Run this whole file in the Supabase SQL Editor.
-- 2. Make your consultant account an admin, e.g.:
--       SELECT public.make_user_admin('you@yourcompany.com');
--    (The account must have signed in at least once so its profile exists.)
-- 3. Sign in on the app -> you'll see the "Consultant" area with all clients.
-- ============================================================================
