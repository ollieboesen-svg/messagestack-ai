import { supabase } from './supabase';
import type { Project } from './supabase';

export interface CreateProjectData {
  name: string;
  description?: string;
  status?: 'draft' | 'active' | 'completed' | 'archived';
}

// Get all projects for current user
export async function getUserProjects(userId: string): Promise<Project[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data || [];
}

// Get single project
export async function getProject(projectId: string): Promise<Project | null> {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // Not found
      return null;
    }
    throw error;
  }

  return data;
}

// Create new project
export async function createProject(userId: string, projectData: CreateProjectData): Promise<Project> {
  const { data, error } = await supabase
    .from('projects')
    .insert({
      user_id: userId,
      name: projectData.name,
      description: projectData.description || '',
      status: projectData.status || 'draft',
      progress: 0,
      current_stage: 'research',
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// Update project
export async function updateProject(
  projectId: string,
  updates: Partial<Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
): Promise<Project> {
  const { data, error } = await supabase
    .from('projects')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', projectId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// Archive project (sets status to 'archived')
export async function archiveProject(projectId: string): Promise<Project> {
  return updateProject(projectId, { status: 'archived' as any });
}

// Unarchive project (sets status back to 'active')
export async function unarchiveProject(projectId: string): Promise<Project> {
  return updateProject(projectId, { status: 'active' });
}

// Delete project
export async function deleteProject(projectId: string): Promise<void> {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId);

  if (error) {
    throw error;
  }
}

// Update project progress and stage
export async function updateProjectProgress(
  projectId: string,
  progress: number,
  stage?: Project['current_stage']
): Promise<Project> {
  const updates: any = { progress };
  if (stage) {
    updates.current_stage = stage;
  }

  return updateProject(projectId, updates);
}

// Save research data for project
export async function saveResearchData(projectId: string, researchData: any) {
  // Check if research data exists
  const { data: existing } = await supabase
    .from('research_data')
    .select('id')
    .eq('project_id', projectId)
    .single();

  if (existing) {
    // Update
    const { data, error } = await supabase
      .from('research_data')
      .update({
        ...researchData,
        updated_at: new Date().toISOString(),
      })
      .eq('project_id', projectId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    // Insert
    const { data, error } = await supabase
      .from('research_data')
      .insert({
        project_id: projectId,
        ...researchData,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

// Get research data for project
export async function getResearchData(projectId: string) {
  const { data, error } = await supabase
    .from('research_data')
    .select('*')
    .eq('project_id', projectId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw error;
  }

  return data;
}

// Save strategy data
export async function saveStrategyData(projectId: string, strategyData: any) {
  const { data: existing } = await supabase
    .from('strategy_data')
    .select('id')
    .eq('project_id', projectId)
    .single();

  if (existing) {
    const { data, error } = await supabase
      .from('strategy_data')
      .update({
        ...strategyData,
        updated_at: new Date().toISOString(),
      })
      .eq('project_id', projectId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase
      .from('strategy_data')
      .insert({
        project_id: projectId,
        ...strategyData,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

// Get strategy data
export async function getStrategyData(projectId: string) {
  const { data, error } = await supabase
    .from('strategy_data')
    .select('*')
    .eq('project_id', projectId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw error;
  }

  return data;
}

// Save message framework
export async function saveMessageFramework(projectId: string, frameworkData: any) {
  const { data: existing } = await supabase
    .from('message_frameworks')
    .select('id')
    .eq('project_id', projectId)
    .single();

  if (existing) {
    const { data, error } = await supabase
      .from('message_frameworks')
      .update({
        ...frameworkData,
        updated_at: new Date().toISOString(),
      })
      .eq('project_id', projectId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    const { data, error} = await supabase
      .from('message_frameworks')
      .insert({
        project_id: projectId,
        ...frameworkData,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

// Get message framework
export async function getMessageFramework(projectId: string) {
  const { data, error } = await supabase
    .from('message_frameworks')
    .select('*')
    .eq('project_id', projectId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw error;
  }

  return data;
}

// Save generated copy
export async function saveGeneratedCopy(projectId: string, copyData: any) {
  const { data, error } = await supabase
    .from('generated_copy')
    .insert({
      project_id: projectId,
      ...copyData,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Get all generated copy for project
export async function getGeneratedCopy(projectId: string) {
  const { data, error } = await supabase
    .from('generated_copy')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// Delete generated copy
export async function deleteGeneratedCopy(copyId: string) {
  const { error } = await supabase
    .from('generated_copy')
    .delete()
    .eq('id', copyId);

  if (error) throw error;
}
