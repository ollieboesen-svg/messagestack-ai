-- Survey Responses Table Migration
-- Run this in Supabase SQL Editor to enable response collection

-- Create survey_responses table
CREATE TABLE IF NOT EXISTS public.survey_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  survey_id TEXT NOT NULL,

  -- Respondent information
  respondent_name TEXT,
  respondent_email TEXT,
  respondent_role TEXT,
  respondent_company TEXT,

  -- Response data
  answers JSONB NOT NULL DEFAULT '{}',

  -- Metadata
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT,

  -- Constraints
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS survey_responses_project_id_idx ON public.survey_responses(project_id);
CREATE INDEX IF NOT EXISTS survey_responses_survey_id_idx ON public.survey_responses(survey_id);
CREATE INDEX IF NOT EXISTS survey_responses_submitted_at_idx ON public.survey_responses(submitted_at DESC);

-- Enable Row Level Security
ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can insert responses (public surveys)
CREATE POLICY "Anyone can submit survey responses"
ON public.survey_responses
FOR INSERT
WITH CHECK (true);

-- Policy: Project owners can view responses
CREATE POLICY "Users can view responses for their projects"
ON public.survey_responses
FOR SELECT
USING (
  project_id IN (
    SELECT id FROM public.projects
    WHERE user_id = auth.uid()
  )
);

-- Policy: Admins can view all responses
CREATE POLICY "Admins can view all responses"
ON public.survey_responses
FOR SELECT
USING (
  auth.uid() IN (
    SELECT id FROM public.profiles WHERE is_admin = true
  )
);

-- Policy: Project owners can delete responses
CREATE POLICY "Users can delete responses for their projects"
ON public.survey_responses
FOR DELETE
USING (
  project_id IN (
    SELECT id FROM public.projects
    WHERE user_id = auth.uid()
  )
);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_survey_responses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS update_survey_responses_updated_at_trigger ON public.survey_responses;
CREATE TRIGGER update_survey_responses_updated_at_trigger
BEFORE UPDATE ON public.survey_responses
FOR EACH ROW
EXECUTE FUNCTION update_survey_responses_updated_at();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Survey responses table created successfully!';
  RAISE NOTICE 'You can now collect survey responses.';
END $$;
