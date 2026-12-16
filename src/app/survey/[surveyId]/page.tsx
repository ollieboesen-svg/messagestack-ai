"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sparkles, CheckCircle, AlertCircle } from "lucide-react";
import { useParams } from "next/navigation";

interface Question {
  id: string;
  text: string;
  type: 'text' | 'multiple-choice' | 'scale';
  options?: string[];
}

interface Survey {
  id: string;
  title: string;
  description: string;
  audience: string;
  questions: Question[];
}

export default function PublicSurveyPage() {
  const params = useParams();
  const surveyId = params?.surveyId as string;

  const [loading, setLoading] = useState(true);
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [projectId, setProjectId] = useState<string>("");
  const [error, setError] = useState<string>("");

  // Form state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [respondentInfo, setRespondentInfo] = useState({
    name: "",
    email: "",
    role: "",
    company: "",
  });
  const [showInfoForm, setShowInfoForm] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Load survey data
  useEffect(() => {
    async function loadSurvey() {
      try {
        setLoading(true);

        // Parse surveyId: format is "projectId_surveyId"
        const parts = surveyId.split('_');
        const pId = parts[0];
        const sId = parts.slice(1).join('_'); // Handle surveyId with underscores
        setProjectId(pId);

        // Fetch project and research data
        const { getProject, getResearchData } = await import("@/lib/projects");
        const project = await getProject(pId);

        if (!project) {
          setError("Survey not found");
          return;
        }

        const researchData = await getResearchData(pId);
        if (!researchData || !researchData.survey_data) {
          setError("Survey not found");
          return;
        }

        // Find the specific survey
        const surveys = researchData.survey_data.surveys || [];
        const foundSurvey = surveys.find((s: Survey) => s.id === sId);

        if (!foundSurvey) {
          setError("Survey not found");
          return;
        }

        setSurvey(foundSurvey);
      } catch (err) {
        console.error("Error loading survey:", err);
        setError("Failed to load survey");
      } finally {
        setLoading(false);
      }
    }

    if (surveyId) {
      loadSurvey();
    }
  }, [surveyId]);

  const handleInfoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowInfoForm(false);
  };

  const handleAnswer = (questionId: string, answer: any) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleNext = () => {
    if (survey && currentQuestionIndex < survey.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (!survey || !projectId) return;

    setSubmitting(true);
    try {
      const { submitSurveyResponse } = await import("@/lib/survey-responses");

      await submitSurveyResponse({
        project_id: projectId,
        survey_id: survey.id,
        respondent_name: respondentInfo.name || undefined,
        respondent_email: respondentInfo.email || undefined,
        respondent_role: respondentInfo.role || undefined,
        respondent_company: respondentInfo.company || undefined,
        answers,
      });

      setSubmitted(true);
    } catch (err) {
      console.error("Error submitting survey:", err);
      alert("Failed to submit survey. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50 flex items-center justify-center">
        <Card className="p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading survey...</p>
        </Card>
      </div>
    );
  }

  if (error || !survey) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50 flex items-center justify-center p-4">
        <Card className="p-12 text-center max-w-md">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Survey Not Found</h2>
          <p className="text-slate-600">{error || "This survey does not exist or has been removed."}</p>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50 flex items-center justify-center p-4">
        <Card className="p-12 text-center max-w-md">
          <CheckCircle className="h-16 w-16 text-teal-600 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Thank You!</h2>
          <p className="text-lg text-slate-600 mb-2">
            Your response has been submitted successfully.
          </p>
          <p className="text-sm text-slate-500">
            We appreciate you taking the time to share your insights.
          </p>
        </Card>
      </div>
    );
  }

  const currentQuestion = survey.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / survey.questions.length) * 100;
  const isLastQuestion = currentQuestionIndex === survey.questions.length - 1;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : null;
  const canProceed = currentAnswer !== undefined && currentAnswer !== null && currentAnswer !== '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50">
      {/* Header */}
      <header className="border-b bg-white/95 backdrop-blur sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{
                  background: "linear-gradient(135deg, #1DD1A1 0%, #1BC4B2 100%)"
                }}
              >
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">MessageStack Survey</h1>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          {/* Respondent Info Form */}
          {showInfoForm ? (
            <Card className="p-8">
              <div className="mb-6">
                <h2 className="text-3xl font-bold text-slate-900 mb-2">{survey.title}</h2>
                {survey.description && (
                  <p className="text-slate-600 mb-4">{survey.description}</p>
                )}
                {survey.audience && (
                  <p className="text-sm text-slate-500">
                    Target Audience: <span className="font-medium">{survey.audience}</span>
                  </p>
                )}
              </div>

              <form onSubmit={handleInfoSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Your Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={respondentInfo.name}
                    onChange={(e) => setRespondentInfo(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={respondentInfo.email}
                    onChange={(e) => setRespondentInfo(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Role/Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={respondentInfo.role}
                    onChange={(e) => setRespondentInfo(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Marketing Manager"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Company (Optional)
                  </label>
                  <input
                    type="text"
                    value={respondentInfo.company}
                    onChange={(e) => setRespondentInfo(prev => ({ ...prev, company: e.target.value }))}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Acme Corp"
                  />
                </div>

                <div className="pt-4">
                  <Button
                    type="submit"
                    className="w-full text-white"
                    style={{ background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)' }}
                  >
                    Start Survey ({survey.questions.length} questions)
                  </Button>
                </div>

                <p className="text-xs text-slate-500 text-center">
                  All fields are optional. You can choose to remain anonymous.
                </p>
              </form>
            </Card>
          ) : (
            <>
              {/* Progress Bar */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-slate-700">
                    Question {currentQuestionIndex + 1} of {survey.questions.length}
                  </span>
                  <span className="text-sm text-slate-500">{Math.round(progress)}% Complete</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${progress}%`,
                      background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)',
                    }}
                  />
                </div>
              </div>

              {/* Question Card */}
              <Card className="p-8 mb-6">
                <h3 className="text-2xl font-bold text-slate-900 mb-6">
                  {currentQuestion.text}
                </h3>

                {/* Answer Input */}
                {currentQuestion.type === 'text' && (
                  <textarea
                    value={currentAnswer || ''}
                    onChange={(e) => handleAnswer(currentQuestion.id, e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-[120px]"
                    placeholder="Type your answer here..."
                  />
                )}

                {currentQuestion.type === 'multiple-choice' && (
                  <div className="space-y-3">
                    {currentQuestion.options?.map((option, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleAnswer(currentQuestion.id, option)}
                        className={`w-full text-left px-4 py-3 border-2 rounded-lg transition-all ${
                          currentAnswer === option
                            ? 'border-teal-500 bg-teal-50'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center">
                          <div className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${
                            currentAnswer === option
                              ? 'border-teal-500 bg-teal-500'
                              : 'border-slate-300'
                          }`}>
                            {currentAnswer === option && (
                              <div className="w-2 h-2 rounded-full bg-white" />
                            )}
                          </div>
                          <span className="text-slate-900">{option}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {currentQuestion.type === 'scale' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center space-x-2">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          onClick={() => handleAnswer(currentQuestion.id, value)}
                          className={`flex-1 py-4 rounded-lg border-2 font-semibold transition-all ${
                            currentAnswer === value
                              ? 'border-teal-500 bg-teal-500 text-white'
                              : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-between text-sm text-slate-500">
                      <span>Strongly Disagree</span>
                      <span>Strongly Agree</span>
                    </div>
                  </div>
                )}
              </Card>

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between">
                <Button
                  onClick={handlePrevious}
                  variant="outline"
                  disabled={currentQuestionIndex === 0}
                >
                  Previous
                </Button>

                {!isLastQuestion ? (
                  <Button
                    onClick={handleNext}
                    disabled={!canProceed}
                    className="text-white"
                    style={{ background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)' }}
                  >
                    Next Question
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={!canProceed || submitting}
                    className="text-white"
                    style={{ background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)' }}
                  >
                    {submitting ? 'Submitting...' : 'Submit Survey'}
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
