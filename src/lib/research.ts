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
// Material readiness — the upload-first flow treats existing documents as the
// core input, a written brief as recommended, and surveys as fully optional.
// ---------------------------------------------------------------------------
export type StepLevel = 'core' | 'recommended' | 'optional';

export interface CompletenessStep {
  id: 'documents' | 'surveys' | 'brief';
  label: string;
  level: StepLevel;
  done: boolean;
  detail: string;
  nudge: string;
}

export interface Completeness {
  steps: CompletenessStep[];
  /** 0–100 signal strength: documents weigh most, brief next, survey responses are a bonus. */
  percent: number;
  readableDocs: number;
  briefWords: number;
  readyForAnalysis: boolean;
  headline: string;
  /** The single most useful thing to add next, or null when the material is strong. */
  nextNudge: string | null;
}

export const MIN_BRIEF_WORDS = 30;

export function getCompleteness(bundle: ResearchBundle, responseCount = 0): Completeness {
  const readableDocs = bundle.documents.filter(
    (d) => d.text_status === 'extracted' || d.text_status === 'truncated'
  ).length;
  const briefWords = bundle.brief.trim() ? bundle.brief.trim().split(/\s+/).length : 0;
  const questionCount = bundle.surveys.reduce((n, s) => n + (s.questions?.length || 0), 0);

  const steps: CompletenessStep[] = [
    {
      id: 'documents',
      label: 'Existing material',
      level: 'core',
      done: readableDocs > 0,
      detail: bundle.documents.length
        ? `${bundle.documents.length} file${bundle.documents.length !== 1 ? 's' : ''}${
            readableDocs ? ` · ${readableDocs} readable` : ' · none readable yet'
          }`
        : 'Nothing uploaded',
      nudge:
        bundle.documents.length && !readableDocs
          ? "We couldn't read text from your files. Try a PDF, Word or PowerPoint export."
          : 'Drop in the deck, brief, brand guidelines or research you already have.',
    },
    {
      id: 'brief',
      label: 'Context only you know',
      level: 'recommended',
      done: briefWords >= MIN_BRIEF_WORDS,
      detail: briefWords ? `${briefWords} words` : 'Not written',
      nudge:
        briefWords > 0 && briefWords < MIN_BRIEF_WORDS
          ? 'A couple more lines on goals, audience or tone will sharpen the strategy.'
          : 'Add a few lines on goals, audience and non-negotiables to sharpen the strategy.',
    },
    {
      id: 'surveys',
      label: 'Stakeholder survey',
      level: 'optional',
      done: bundle.surveys.length > 0 && responseCount > 0,
      detail: bundle.surveys.length
        ? `${bundle.surveys.length} survey${bundle.surveys.length !== 1 ? 's' : ''} · ${questionCount} question${
            questionCount !== 1 ? 's' : ''
          } · ${responseCount} response${responseCount !== 1 ? 's' : ''}`
        : 'Skipped',
      nudge: 'Only needed if you want fresh input from customers, prospects or your team.',
    },
  ];

  // Signal strength: documents carry most weight, the brief adds focus,
  // survey responses are a bonus rather than a requirement.
  const docScore = readableDocs === 0 ? 0 : readableDocs === 1 ? 50 : 62;
  const briefScore = Math.round(Math.min(briefWords, MIN_BRIEF_WORDS * 2) / (MIN_BRIEF_WORDS * 2) * 28);
  const surveyScore = responseCount > 0 ? 10 : 0;
  const percent = Math.min(100, docScore + briefScore + surveyScore);

  const readyForAnalysis = readableDocs > 0 || briefWords >= MIN_BRIEF_WORDS || responseCount > 0;

  let headline: string;
  let nextNudge: string | null = null;
  if (!readyForAnalysis) {
    headline = 'Add one document or a short brief to get going.';
    nextNudge = briefWords > 0 ? steps[1].nudge : steps[0].nudge;
  } else if (readableDocs === 0) {
    headline = 'Enough to analyse. A document would add real evidence.';
    nextNudge = steps[0].nudge;
  } else if (briefWords < MIN_BRIEF_WORDS) {
    headline = 'Enough to analyse. A little context will sharpen it.';
    nextNudge = steps[1].nudge;
  } else {
    headline = 'Strong starting point. You’re ready to analyse.';
  }

  return { steps, percent, readableDocs, briefWords, readyForAnalysis, headline, nextNudge };
}
