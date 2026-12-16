import { supabase } from './supabase';
import type { ExtractionStatus } from './document-text';

const BUCKET = 'project-documents';

export interface ProjectDocument {
  id: string;
  name: string;
  size: number;
  type: string;
  path: string;
  uploaded_at: string;
  /** Machine-readable text pulled out of the file in the browser. */
  text?: string;
  text_status?: ExtractionStatus;
  word_count?: number;
  pages?: number;
  themes?: string[];
  extract_error?: string;
}

export interface ResearchBundle {
  surveys: any[];
  documents: ProjectDocument[];
  brief: string;
}

const emptyBundle = (): ResearchBundle => ({ surveys: [], documents: [], brief: '' });

// Load the full research bundle (surveys + documents + brief) for a project.
export async function getResearchBundle(projectId: string): Promise<ResearchBundle> {
  const { data, error } = await supabase
    .from('research_data')
    .select('survey_data')
    .eq('project_id', projectId)
    .single();

  if (error) {
    // No research row yet — return an empty bundle
    if (error.code === 'PGRST116') return emptyBundle();
    throw error;
  }

  const sd = (data?.survey_data as any) || {};
  return {
    surveys: Array.isArray(sd.surveys) ? sd.surveys : [],
    documents: Array.isArray(sd.documents) ? sd.documents : [],
    brief: typeof sd.brief === 'string' ? sd.brief : '',
  };
}

// Save the full research bundle. All three parts live inside survey_data so a
// single write keeps surveys, documents and the brief consistent together.
export async function saveResearchBundle(projectId: string, bundle: ResearchBundle) {
  const { saveResearchData } = await import('./projects');
  return saveResearchData(projectId, {
    survey_data: {
      surveys: bundle.surveys || [],
      documents: bundle.documents || [],
      brief: bundle.brief || '',
    },
  });
}

// Upload a briefing document to storage and return its metadata.
export async function uploadProjectDocument(
  projectId: string,
  file: File
): Promise<ProjectDocument> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${projectId}/${Date.now()}_${safeName}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;

  return {
    id: Math.random().toString(36).slice(2, 10),
    name: file.name,
    size: file.size,
    type: file.type || 'application/octet-stream',
    path,
    uploaded_at: new Date().toISOString(),
  };
}

// Create a short-lived signed URL to view/download a private document.
export async function getDocumentUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}

// Remove a document from storage.
export async function deleteProjectDocument(path: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) throw error;
}

// Detect whether the storage bucket has been created (setup SQL run).
export async function isStorageReady(): Promise<boolean> {
  try {
    const { error } = await supabase.storage.from(BUCKET).list('', { limit: 1 });
    return !error;
  } catch {
    return false;
  }
}

/** Fetch an uploaded document back as a Blob so its text can be re-extracted. */
export async function downloadProjectDocument(path: string): Promise<Blob> {
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------------
// Research completeness — drives the checklist and the nudges around it
// ---------------------------------------------------------------------------
export interface CompletenessStep {
  id: 'documents' | 'surveys' | 'brief';
  label: string;
  done: boolean;
  detail: string;
  nudge: string;
}

export interface Completeness {
  steps: CompletenessStep[];
  completed: number;
  total: number;
  percent: number;
  readyForAnalysis: boolean;
  headline: string;
}

export function getCompleteness(bundle: ResearchBundle, responseCount = 0): Completeness {
  const readableDocs = bundle.documents.filter(
    (d) => d.text_status === 'extracted' || d.text_status === 'truncated'
  ).length;
  const briefWords = bundle.brief.trim() ? bundle.brief.trim().split(/\s+/).length : 0;
  const questionCount = bundle.surveys.reduce((n, s) => n + (s.questions?.length || 0), 0);

  const steps: CompletenessStep[] = [
    {
      id: 'documents',
      label: 'Briefing documents',
      done: bundle.documents.length > 0,
      detail: bundle.documents.length
        ? `${bundle.documents.length} file${bundle.documents.length !== 1 ? 's' : ''}${
            readableDocs ? ` · ${readableDocs} readable` : ' · none readable yet'
          }`
        : 'Nothing uploaded',
      nudge: 'Upload the existing deck, brief or brand guidelines so nothing is lost.',
    },
    {
      id: 'surveys',
      label: 'Surveys',
      done: bundle.surveys.length > 0 && questionCount > 0,
      detail: bundle.surveys.length
        ? `${bundle.surveys.length} survey${bundle.surveys.length !== 1 ? 's' : ''} · ${questionCount} question${
            questionCount !== 1 ? 's' : ''
          } · ${responseCount} response${responseCount !== 1 ? 's' : ''}`
        : 'None created',
      nudge:
        bundle.surveys.length && !questionCount
          ? 'Your survey has no questions yet — add a few before sharing it.'
          : 'Create a short survey to get structured input from stakeholders.',
    },
    {
      id: 'brief',
      label: 'Brief & context',
      done: briefWords >= 30,
      detail: briefWords ? `${briefWords} words` : 'Empty',
      nudge:
        briefWords > 0 && briefWords < 30
          ? 'Add a little more — goals, audience and constraints make the analysis much sharper.'
          : 'Write the background only you know: goals, audience, tone, non-negotiables.',
    },
  ];

  const completed = steps.filter((s) => s.done).length;
  const percent = Math.round((completed / steps.length) * 100);
  const readyForAnalysis = readableDocs > 0 || briefWords >= 30 || responseCount > 0;

  const headline =
    completed === 3
      ? 'All three inputs are in. Your analysis will be as strong as it gets.'
      : completed === 0
      ? 'Nothing captured yet — start with whichever input you already have.'
      : `${completed} of 3 inputs captured. Adding the rest will sharpen your strategy.`;

  return { steps, completed, total: steps.length, percent, readyForAnalysis, headline };
}
