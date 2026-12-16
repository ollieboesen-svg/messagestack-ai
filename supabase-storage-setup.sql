-- ============================================================================
-- MessageStack — Project Documents storage setup
-- Run this ONCE in your Supabase SQL Editor (after supabase-schema.sql).
-- It creates a private bucket for briefing documents and scopes access so a
-- user can only touch files inside their own projects. Safe to re-run.
--
-- File path convention used by the app:  {projectId}/{timestamp_filename}
-- ============================================================================

-- 1. Create the private bucket (50 MB per-file limit)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('project-documents', 'project-documents', false, 52428800)
ON CONFLICT (id) DO UPDATE
  SET file_size_limit = EXCLUDED.file_size_limit;

-- 2. Upload: only into a project you own
DROP POLICY IF EXISTS "Users upload own project docs" ON storage.objects;
CREATE POLICY "Users upload own project docs" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'project-documents'
    AND EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id::text = (storage.foldername(name))[1]
        AND projects.user_id = auth.uid()
    )
  );

-- 3. Read: owners of the project, or an admin/consultant
DROP POLICY IF EXISTS "Users view own project docs" ON storage.objects;
CREATE POLICY "Users view own project docs" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'project-documents'
    AND (
      EXISTS (
        SELECT 1 FROM public.projects
        WHERE projects.id::text = (storage.foldername(name))[1]
          AND projects.user_id = auth.uid()
      )
      OR COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid() LIMIT 1), false) = true
    )
  );

-- 4. Delete: only from a project you own
DROP POLICY IF EXISTS "Users delete own project docs" ON storage.objects;
CREATE POLICY "Users delete own project docs" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'project-documents'
    AND EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id::text = (storage.foldername(name))[1]
        AND projects.user_id = auth.uid()
    )
  );

-- ============================================================================
-- DONE. After running this, the "Upload briefing documents" option in the
-- Research section will store real files securely per project.
-- ============================================================================
