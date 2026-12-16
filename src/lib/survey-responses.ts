import { supabase } from './supabase';

export interface SurveyResponse {
  id: string;
  project_id: string;
  survey_id: string;
  respondent_name?: string;
  respondent_email?: string;
  respondent_role?: string;
  respondent_company?: string;
  answers: Record<string, any>;
  submitted_at: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  updated_at: string;
}

export interface SubmitResponseData {
  project_id: string;
  survey_id: string;
  respondent_name?: string;
  respondent_email?: string;
  respondent_role?: string;
  respondent_company?: string;
  answers: Record<string, any>;
}

// Submit a survey response (public - no auth required)
export async function submitSurveyResponse(data: SubmitResponseData): Promise<SurveyResponse> {
  const { data: response, error } = await supabase
    .from('survey_responses')
    .insert({
      project_id: data.project_id,
      survey_id: data.survey_id,
      respondent_name: data.respondent_name || null,
      respondent_email: data.respondent_email || null,
      respondent_role: data.respondent_role || null,
      respondent_company: data.respondent_company || null,
      answers: data.answers,
    })
    .select()
    .single();

  if (error) {
    console.error('Error submitting response:', error);
    throw error;
  }

  return response;
}

// Get all responses for a specific survey
export async function getSurveyResponses(surveyId: string): Promise<SurveyResponse[]> {
  const { data, error } = await supabase
    .from('survey_responses')
    .select('*')
    .eq('survey_id', surveyId)
    .order('submitted_at', { ascending: false });

  if (error) {
    console.error('Error fetching survey responses:', error);
    // Return empty array if table doesn't exist yet
    return [];
  }

  return data || [];
}

// Get all responses for a project
export async function getProjectResponses(projectId: string): Promise<SurveyResponse[]> {
  const { data, error } = await supabase
    .from('survey_responses')
    .select('*')
    .eq('project_id', projectId)
    .order('submitted_at', { ascending: false });

  if (error) {
    console.error('Error fetching project responses:', error);
    throw error;
  }

  return data || [];
}

// Get a single response by ID
export async function getResponseById(responseId: string): Promise<SurveyResponse | null> {
  const { data, error } = await supabase
    .from('survey_responses')
    .select('*')
    .eq('id', responseId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    console.error('Error fetching response:', error);
    throw error;
  }

  return data;
}

// Delete a response
export async function deleteResponse(responseId: string): Promise<void> {
  const { error } = await supabase
    .from('survey_responses')
    .delete()
    .eq('id', responseId);

  if (error) {
    console.error('Error deleting response:', error);
    throw error;
  }
}

// Get response count for a survey
export async function getSurveyResponseCount(surveyId: string): Promise<number> {
  const { count, error } = await supabase
    .from('survey_responses')
    .select('*', { count: 'exact', head: true })
    .eq('survey_id', surveyId);

  if (error) {
    console.error('Error counting responses:', error);
    return 0;
  }

  return count || 0;
}

// Get response analytics for a survey
export async function getSurveyAnalytics(surveyId: string) {
  const responses = await getSurveyResponses(surveyId);

  const totalResponses = responses.length;
  const uniqueRespondents = new Set(responses.map(r => r.respondent_email).filter(Boolean)).size;

  // Calculate completion rate (assuming all submitted responses are complete)
  const completionRate = totalResponses > 0 ? 100 : 0;

  // Get response timeline (group by date)
  const responsesByDate: Record<string, number> = {};
  responses.forEach(r => {
    const date = new Date(r.submitted_at).toISOString().split('T')[0];
    responsesByDate[date] = (responsesByDate[date] || 0) + 1;
  });

  return {
    totalResponses,
    uniqueRespondents,
    completionRate,
    responsesByDate,
    latestResponse: responses[0]?.submitted_at || null,
  };
}

// Export responses to CSV format
export function exportResponsesToCSV(responses: SurveyResponse[], surveyTitle: string): string {
  if (responses.length === 0) {
    return 'No responses to export';
  }

  // Get all unique question IDs from answers
  const questionIds = new Set<string>();
  responses.forEach(r => {
    Object.keys(r.answers).forEach(qId => questionIds.add(qId));
  });

  // Create CSV header
  const headers = [
    'Response ID',
    'Submitted At',
    'Name',
    'Email',
    'Role',
    'Company',
    ...Array.from(questionIds).sort(),
  ];

  // Create CSV rows
  const rows = responses.map(r => {
    return [
      r.id,
      new Date(r.submitted_at).toISOString(),
      r.respondent_name || '',
      r.respondent_email || '',
      r.respondent_role || '',
      r.respondent_company || '',
      ...Array.from(questionIds).sort().map(qId => {
        const answer = r.answers[qId];
        if (Array.isArray(answer)) {
          return answer.join('; ');
        }
        return answer || '';
      }),
    ];
  });

  // Combine headers and rows
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');

  return csvContent;
}
