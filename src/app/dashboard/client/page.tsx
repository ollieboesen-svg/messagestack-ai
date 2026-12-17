"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Plus,
  ArrowRight,
  Settings,
  LogOut,
  BarChart3,
  FileText,
  Grid3X3,
  MessageSquare,
  Clock,
  CheckCircle,
  Users,
  Target,
  TrendingUp,
  Calendar,
  Bell,
  Search,
  AlertCircle,
  X,
  Shield,
  MoreVertical,
  Edit3,
  Archive,
  Trash2,
  ArchiveRestore,
  Save
} from "lucide-react";
import Link from "next/link";

import type { Project as SupabaseProject } from "@/lib/supabase";

interface Project {
  id: string;
  name: string;
  status: 'active' | 'completed' | 'draft' | 'archived';
  progress: number;
  lastUpdated: Date;
  stage: string;
  description?: string;
}

// Helper to convert Supabase project to dashboard project
function toDisplayProject(p: SupabaseProject): Project {
  return {
    id: p.id,
    name: p.name,
    status: p.status,
    progress: p.progress,
    lastUpdated: new Date(p.updated_at),
    stage: p.current_stage === 'research' ? 'Research' :
           p.current_stage === 'analytics' ? 'Analytics' :
           p.current_stage === 'strategy' ? 'Strategy' :
           p.current_stage === 'message_frameworks' ? 'Message Frameworks' :
           'Copy Generation',
    description: p.description || "",
  };
}

export default function ClientDashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [userName, setUserName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDescription, setNewProjectDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Edit project states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editProjectName, setEditProjectName] = useState("");
  const [editProjectDescription, setEditProjectDescription] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Archive states
  const [showArchived, setShowArchived] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      if (openMenuId) setOpenMenuId(null);
    };

    if (openMenuId) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [openMenuId]);

  // Load user data and projects on mount
  useEffect(() => {
    async function loadUserData() {
      try {
        const { getCurrentUser, getUserProfile } = await import("@/lib/auth");
        const { getUserProjects } = await import("@/lib/projects");

        // Get current user
        const user = await getCurrentUser();

        if (!user) {
          // Not logged in - redirect to login
          window.location.href = "/login";
          return;
        }

        // Get user profile
        try {
          const profile = await getUserProfile(user.id);
          setUserName(profile?.full_name || user.email?.split('@')[0] || "User");
          setIsAdmin(profile?.is_admin || false);
        } catch (profileErr: any) {
          console.warn("Profile fetch failed:", profileErr);
          // Use email as fallback
          setUserName(user.email?.split('@')[0] || "User");
          setIsAdmin(false);
        }

        // Get user's projects
        try {
          const userProjects = await getUserProjects(user.id);
          const displayProjects = userProjects.map(toDisplayProject);
          setProjects(displayProjects);
        } catch (projectsErr: any) {
          console.warn("Projects fetch failed:", projectsErr);
          // Start with empty projects - user can create new ones
          setProjects([]);
        }

        setIsLoading(false);
      } catch (err: any) {
        console.error("Critical error loading user data:", err);

        // If auth error, redirect to login
        if (err.message?.includes("not authenticated") || err.message?.includes("JWT")) {
          window.location.href = "/login";
          return;
        }

        // For non-auth errors, show empty state instead of error
        setUserName("User");
        setProjects([]);
        setError("");
        setIsLoading(false);
      }
    }

    loadUserData();
  }, []);

  // Create new project
  const handleCreateProject = async () => {
    if (!newProjectName.trim()) {
      alert("Please enter a project name");
      return;
    }

    setIsCreating(true);
    try {
      const { getCurrentUser } = await import("@/lib/auth");
      const { createProject } = await import("@/lib/projects");

      const user = await getCurrentUser();
      if (!user) {
        window.location.href = "/login";
        return;
      }

      // Create the project
      const newProject = await createProject(user.id, {
        name: newProjectName,
        description: newProjectDescription,
        status: 'active'
      });

      // Upload-first flow: go straight to adding existing material
      window.location.href = `/project/${newProject.id}/research`;
    } catch (error: any) {
      console.error("Create project error:", error);
      alert("Failed to create project: " + (error.message || "Unknown error"));
      setIsCreating(false);
    }
  };

  // Filter projects based on showArchived
  const filteredProjects = showArchived
    ? projects
    : projects.filter(p => p.status !== 'archived');

  // Edit project handler
  const handleEditProject = async () => {
    if (!editProjectName.trim() || !editingProject) {
      alert("Please enter a project name");
      return;
    }

    setIsUpdating(true);
    try {
      const { updateProject } = await import("@/lib/projects");

      await updateProject(editingProject.id, {
        name: editProjectName,
        description: editProjectDescription
      });

      // Update local state
      setProjects(projects.map(p =>
        p.id === editingProject.id
          ? { ...p, name: editProjectName, description: editProjectDescription }
          : p
      ));

      setShowEditModal(false);
      setEditingProject(null);
      setEditProjectName("");
      setEditProjectDescription("");
    } catch (error: any) {
      console.error("Update project error:", error);
      alert("Failed to update project: " + (error.message || "Unknown error"));
    } finally {
      setIsUpdating(false);
    }
  };

  // Archive project handler
  const handleArchiveProject = async (project: Project) => {
    if (!confirm(`Archive "${project.name}"? You can restore it later from archived projects.`)) return;

    try {
      const { archiveProject } = await import("@/lib/projects");
      await archiveProject(project.id);

      // Update local state
      setProjects(projects.map(p =>
        p.id === project.id
          ? { ...p, status: 'archived' as any }
          : p
      ));

      setOpenMenuId(null);
    } catch (error: any) {
      console.error("Archive project error:", error);
      alert("Failed to archive project: " + (error.message || "Unknown error"));
    }
  };

  // Unarchive project handler
  const handleUnarchiveProject = async (project: Project) => {
    try {
      const { unarchiveProject } = await import("@/lib/projects");
      await unarchiveProject(project.id);

      // Update local state
      setProjects(projects.map(p =>
        p.id === project.id
          ? { ...p, status: 'active' }
          : p
      ));

      setOpenMenuId(null);
    } catch (error: any) {
      console.error("Unarchive project error:", error);
      alert("Failed to restore project: " + (error.message || "Unknown error"));
    }
  };

  // Delete project handler
  const handleDeleteProject = async (project: Project) => {
    if (!confirm(`Permanently delete "${project.name}"? This cannot be undone!`)) return;

    try {
      const { deleteProject } = await import("@/lib/projects");
      await deleteProject(project.id);

      // Remove from local state
      setProjects(projects.filter(p => p.id !== project.id));
      setOpenMenuId(null);
    } catch (error: any) {
      console.error("Delete project error:", error);
      alert("Failed to delete project: " + (error.message || "Unknown error"));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-700';
      case 'completed': return 'bg-blue-100 text-blue-700';
      case 'archived': return 'bg-amber-100 text-amber-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50">
      {/* Header */}
      <header className="border-b bg-white/95 backdrop-blur sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <div className="flex items-center cursor-pointer group">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg"
                    style={{
                      background: "linear-gradient(135deg, #1DD1A1 0%, #1BC4B2 100%)"
                    }}
                  >
                    <Sparkles className="h-5 w-5 text-white group-hover:rotate-12 transition-transform duration-300" />
                  </div>
                </div>
              </Link>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-bold text-slate-900">Client Dashboard</h1>
                  {isAdmin && (
                    <Badge className="bg-purple-100 text-purple-700">
                      <Shield className="h-3 w-3 mr-1" />
                      Admin
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-slate-600">
                  Welcome back, {isLoading ? "..." : userName}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {isAdmin && (
                <Link href="/dashboard/consultant">
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-purple-200 text-purple-700 hover:bg-purple-50"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Consultant View
                  </Button>
                </Link>
              )}
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    const { signOut } = await import("@/lib/auth");
                    await signOut();
                    window.location.href = "/login";
                  } catch (error) {
                    console.error("Sign out error:", error);
                  }
                }}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">

            {/* Loading State */}
            {isLoading && (
              <Card className="p-12 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
                <p className="text-slate-600">Loading your projects...</p>
              </Card>
            )}

            {/* Error State */}
            {error && !isLoading && (
              <Card className="p-6 bg-red-50 border-red-200">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-red-900">Error</p>
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                </div>
              </Card>
            )}

            {!isLoading && !error && (
              <>
            {/* Quick Stats */}
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                    <FileText className="h-5 w-5 text-teal-600" />
                  </div>
                  <Badge variant="outline" className="text-xs">Active</Badge>
                </div>
                <p className="text-2xl font-bold text-slate-900">{projects.filter(p => p.status === 'active').length}</p>
                <p className="text-sm text-slate-600">Active Projects</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Target className="h-5 w-5 text-blue-600" />
                  </div>
                  <Badge className="bg-green-100 text-green-700 text-xs">On Track</Badge>
                </div>
                <p className="text-2xl font-bold text-slate-900">85%</p>
                <p className="text-sm text-slate-600">Avg Progress</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-purple-600" />
                  </div>
                  <Badge variant="outline" className="text-xs">+12%</Badge>
                </div>
                <p className="text-2xl font-bold text-slate-900">24</p>
                <p className="text-sm text-slate-600">Assets Created</p>
              </Card>
            </div>

            {/* Projects */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <h2 className="text-2xl font-bold text-slate-900">Your Projects</h2>
                  {projects.filter(p => p.status === 'archived').length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowArchived(!showArchived)}
                      className={showArchived ? 'bg-amber-50 border-amber-300' : ''}
                    >
                      <Archive className="h-3 w-3 mr-1" />
                      {showArchived ? 'Hide Archived' : 'Show Archived'} ({projects.filter(p => p.status === 'archived').length})
                    </Button>
                  )}
                </div>
                <Button
                  onClick={() => setShowCreateModal(true)}
                  className="text-white"
                  style={{background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)'}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Project
                </Button>
              </div>

              {/* Empty State */}
              {filteredProjects.length === 0 && !showArchived ? (
                <Card className="p-12 text-center">
                  <div className="max-w-md mx-auto">
                    <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <FileText className="h-8 w-8 text-teal-600" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">No projects yet</h3>
                    <p className="text-slate-600 mb-6">
                      Create a project, drop in the material you already have, and go straight to findings, strategy and copy.
                    </p>
                    <Button
                      className="text-white"
                      style={{background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)'}}
                      onClick={() => setShowCreateModal(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create Your First Project
                    </Button>
                  </div>
                </Card>
              ) : filteredProjects.length === 0 && showArchived ? (
                <Card className="p-12 text-center">
                  <Archive className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                  <h3 className="text-xl font-bold text-slate-900 mb-2">No archived projects</h3>
                  <p className="text-slate-600">Projects you archive will appear here</p>
                </Card>
              ) : (
                <div className="space-y-4">
                {filteredProjects.map(project => (
                  <Card key={project.id} className={`p-6 hover:shadow-md transition-shadow ${project.status === 'archived' ? 'bg-slate-50 border-slate-300' : ''}`}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-bold text-slate-900">{project.name}</h3>
                          <Badge className={`text-xs ${getStatusColor(project.status)}`}>
                            {project.status}
                          </Badge>
                        </div>
                        {project.description && (
                          <p className="text-sm text-slate-600 mb-2">{project.description}</p>
                        )}
                        <div className="flex items-center space-x-4 text-sm text-slate-600">
                          <span className="flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            Updated {Math.floor((Date.now() - project.lastUpdated.getTime()) / 3600000)}h ago
                          </span>
                          <span className="flex items-center">
                            <Target className="h-4 w-4 mr-1" />
                            {project.stage === 'Strategy' ? 'Analytics & Strategy' : project.stage}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {project.status !== 'archived' && (
                          <Link href={`/project/${project.id}`}>
                            <Button variant="outline" size="sm">
                              Open
                              <ArrowRight className="h-4 w-4 ml-2" />
                            </Button>
                          </Link>
                        )}
                        <div className="relative">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(openMenuId === project.id ? null : project.id);
                            }}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                          {openMenuId === project.id && (
                            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-10">
                              <button
                                onClick={() => {
                                  setEditingProject(project);
                                  setEditProjectName(project.name);
                                  setEditProjectDescription(project.description || '');
                                  setShowEditModal(true);
                                  setOpenMenuId(null);
                                }}
                                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center"
                              >
                                <Edit3 className="h-4 w-4 mr-2" />
                                Edit Details
                              </button>
                              {project.status === 'archived' ? (
                                <button
                                  onClick={() => handleUnarchiveProject(project)}
                                  className="w-full px-4 py-2 text-left text-sm text-teal-700 hover:bg-teal-50 flex items-center"
                                >
                                  <ArchiveRestore className="h-4 w-4 mr-2" />
                                  Restore Project
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleArchiveProject(project)}
                                  className="w-full px-4 py-2 text-left text-sm text-amber-700 hover:bg-amber-50 flex items-center"
                                >
                                  <Archive className="h-4 w-4 mr-2" />
                                  Archive Project
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteProject(project)}
                                className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Forever
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {project.status !== 'archived' && (
                      <>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-600">Progress</span>
                            <span className="font-semibold text-slate-900">{project.progress}%</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2">
                            <div
                              className="h-2 rounded-full transition-all duration-300"
                              style={{
                                width: `${project.progress}%`,
                                background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)'
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100">
                          <Link href={`/project/${project.id}/research`}>
                            <Button variant="ghost" size="sm" className="text-xs hover:bg-teal-50 hover:text-teal-700">
                              <FileText className="h-3 w-3 mr-1" />
                              Material
                            </Button>
                          </Link>
                          <Link href={`/project/${project.id}/analytics`}>
                            <Button variant="ghost" size="sm" className="text-xs hover:bg-cyan-50 hover:text-cyan-700">
                              <BarChart3 className="h-3 w-3 mr-1" />
                              Strategy
                            </Button>
                          </Link>
                          <Link href={`/project/${project.id}/message-grid`}>
                            <Button variant="ghost" size="sm" className="text-xs hover:bg-blue-50 hover:text-blue-700">
                              <Grid3X3 className="h-3 w-3 mr-1" />
                              Frameworks
                            </Button>
                          </Link>
                          <Link href={`/project/${project.id}/copy-engine`}>
                            <Button variant="ghost" size="sm" className="text-xs hover:bg-indigo-50 hover:text-indigo-700">
                              <MessageSquare className="h-3 w-3 mr-1" />
                              Content
                            </Button>
                          </Link>
                        </div>
                      </>
                    )}
                  </Card>
                ))}
                </div>
              )}
            </div>
            </>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Quick Actions */}
            <Card className="p-6">
              <h3 className="font-bold text-slate-900 mb-4">Explore Features</h3>
              <div className="space-y-2">
                <Link href="/demo/dashboard">
                  <Button variant="outline" className="w-full justify-start">
                    <Users className="h-4 w-4 mr-2" />
                    Try Demo Project
                  </Button>
                </Link>
                {projects.length > 0 && (
                  <Link href={`/project/${projects[0].id}/research`}>
                    <Button variant="outline" className="w-full justify-start border-teal-200 hover:bg-teal-50">
                      <FileText className="h-4 w-4 mr-2" />
                      Add material
                    </Button>
                  </Link>
                )}
              </div>
            </Card>

            {/* Recent Activity */}
            <Card className="p-6">
              <h3 className="font-bold text-slate-900 mb-4">Recent Activity</h3>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-900 font-medium">Copy approved</p>
                    <p className="text-xs text-slate-500">Product Launch Email • 2h ago</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <FileText className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-900 font-medium">Strategy updated</p>
                    <p className="text-xs text-slate-500">Brand Refresh • 5h ago</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Users className="h-4 w-4 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-900 font-medium">Team member added</p>
                    <p className="text-xs text-slate-500">John joined the project • 1d ago</p>
                  </div>
                </div>
              </div>
            </Card>

            {/* Upcoming */}
            <Card className="p-6 bg-gradient-to-br from-teal-50 to-blue-50 border-teal-200">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center">
                <Calendar className="h-5 w-5 mr-2 text-teal-600" />
                Upcoming
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Review Session</p>
                    <p className="text-xs text-slate-600">Tomorrow, 2:00 PM</p>
                  </div>
                  <Badge variant="outline" className="text-xs">Tomorrow</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Launch Deadline</p>
                    <p className="text-xs text-slate-600">Dec 15, 2024</p>
                  </div>
                  <Badge variant="outline" className="text-xs">7 days</Badge>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900">Create New Project</h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setNewProjectName("");
                  setNewProjectDescription("");
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Project Name *
                </label>
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g., Product Launch Q1 2024"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={newProjectDescription}
                  onChange={(e) => setNewProjectDescription(e.target.value)}
                  placeholder="Brief description of your messaging project..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <div className="flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-2.5">
                <FileText className="h-4 w-4 text-teal-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-slate-700">
                  <strong className="text-slate-900">Next:</strong> upload the decks, briefs and brand material you
                  already have. No survey needed.
                </p>
              </div>

              <div className="flex space-x-3 pt-4">
                <Button
                  onClick={handleCreateProject}
                  disabled={isCreating || !newProjectName.trim()}
                  className="flex-1 text-white"
                  style={{background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)'}}
                >
                  {isCreating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      Create & add material
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewProjectName("");
                    setNewProjectDescription("");
                  }}
                  variant="outline"
                  disabled={isCreating}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Edit Project Modal */}
      {showEditModal && editingProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900">Edit Project</h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingProject(null);
                  setEditProjectName("");
                  setEditProjectDescription("");
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Project Name *
                </label>
                <input
                  type="text"
                  value={editProjectName}
                  onChange={(e) => setEditProjectName(e.target.value)}
                  placeholder="e.g., Product Launch Q1 2024"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={editProjectDescription}
                  onChange={(e) => setEditProjectDescription(e.target.value)}
                  placeholder="Brief description of your messaging project..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <Button
                  onClick={handleEditProject}
                  disabled={isUpdating || !editProjectName.trim()}
                  className="flex-1 text-white"
                  style={{background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)'}}
                >
                  {isUpdating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingProject(null);
                    setEditProjectName("");
                    setEditProjectDescription("");
                  }}
                  variant="outline"
                  disabled={isUpdating}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
