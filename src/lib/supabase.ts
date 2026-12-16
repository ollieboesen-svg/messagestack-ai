import { createClient } from '@supabase/supabase-js';

// Check if Supabase is configured
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = () => {
  return supabaseUrl &&
         supabaseAnonKey &&
         supabaseUrl !== 'https://your-project-ref.supabase.co' &&
         supabaseAnonKey !== 'your-anon-key-here';
};

// Standalone client
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);

// Browser client for client components (same as standalone for now)
export const createBrowserClient = () => {
  return createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder-key'
  );
};

// Database Types
export interface User {
  id: string;
  email: string;
  full_name: string;
  company: string;
  job_title: string;
  user_type: 'client' | 'consultant';
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  status: 'draft' | 'active' | 'completed' | 'archived';
  progress: number;
  current_stage: 'research' | 'analytics' | 'strategy' | 'message_frameworks' | 'copy_generation';
  created_at: string;
  updated_at: string;
}

export interface ResearchData {
  id: string;
  project_id: string;
  survey_data: any;
  responses: any[];
  insights: any[];
  created_at: string;
  updated_at: string;
}

export interface StrategyData {
  id: string;
  project_id: string;
  imperatives: any[];
  positioning_brief: any;
  analytics_summary: any;
  created_at: string;
  updated_at: string;
}

export interface MessageFramework {
  id: string;
  project_id: string;
  framework_type: string;
  audiences: any[];
  frameworks: any[];
  created_at: string;
  updated_at: string;
}

export interface GeneratedCopy {
  id: string;
  project_id: string;
  channel: string;
  tone: string;
  audience: string;
  content: string;
  quality_score: any;
  created_at: string;
}
