import { supabase } from './supabase';
import type { Project } from './supabase';

export interface ClientProfile {
  id: string;
  email: string;
  full_name: string | null;
  company: string | null;
  job_title: string | null;
  user_type: string;
  is_admin: boolean;
  created_at: string;
}

// Is the current signed-in user an admin/consultant?
export async function isCurrentUserAdmin(): Promise<boolean> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single();
  return !!data?.is_admin;
}

// List every client profile (admin only — uses the guarded RPC).
// Throws if the RPC/admin setup SQL hasn't been run yet.
export async function getAllClients(): Promise<ClientProfile[]> {
  const { data, error } = await supabase.rpc('admin_list_clients');
  if (error) throw error;
  return (data as ClientProfile[]) || [];
}

// Get every project across all clients (admins can read all via RLS policy).
export async function getAllProjects(): Promise<Project[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
