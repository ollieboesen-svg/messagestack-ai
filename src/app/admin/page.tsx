"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Users,
  FolderKanban,
  Settings,
  LogOut,
  Shield,
  ArrowLeft,
  Mail,
  Building2,
  Calendar,
  Activity
} from "lucide-react";
import Link from "next/link";

export default function AdminDashboard() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allProjects, setAllProjects] = useState<any[]>([]);
  const [adminName, setAdminName] = useState("");

  useEffect(() => {
    async function checkAdminAndLoadData() {
      try {
        const { getCurrentUser, getUserProfile } = await import("@/lib/auth");
        const user = await getCurrentUser();

        if (!user) {
          window.location.href = "/login";
          return;
        }

        const profile = await getUserProfile(user.id);

        if (!profile?.is_admin) {
          // Not an admin - redirect to regular dashboard
          alert("Access denied. Admin privileges required.");
          window.location.href = "/dashboard/client";
          return;
        }

        setIsAdmin(true);
        setAdminName(profile.full_name || user.email?.split('@')[0] || "Admin");

        // Load all users and projects (admin can see everything)
        // TODO: Implement these functions in lib/admin.ts
        // const users = await getAllUsers();
        // const projects = await getAllProjects();
        // setAllUsers(users);
        // setAllProjects(projects);

        setIsLoading(false);
      } catch (err: any) {
        console.error("Admin check failed:", err);
        window.location.href = "/login";
      }
    }

    checkAdminAndLoadData();
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50">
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
                      background: "linear-gradient(135deg, #9333EA 0%, #7C3AED 100%)"
                    }}
                  >
                    <Shield className="h-5 w-5 text-white group-hover:rotate-12 transition-transform duration-300" />
                  </div>
                </div>
              </Link>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-bold text-slate-900">Admin Dashboard</h1>
                  <Badge className="bg-purple-100 text-purple-700">
                    <Shield className="h-3 w-3 mr-1" />
                    Admin
                  </Badge>
                </div>
                <p className="text-sm text-slate-600">Welcome, {adminName}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Link href="/dashboard/client">
                <Button variant="outline" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  My Dashboard
                </Button>
              </Link>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const { signOut } = await import("@/lib/auth");
                  await signOut();
                  window.location.href = "/login";
                }}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Banner */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-800 text-white py-3">
        <div className="container mx-auto px-4">
          <p className="text-center text-sm font-medium flex items-center justify-center">
            <Shield className="h-4 w-4 mr-2" />
            Admin Mode - You can view and manage all users and projects
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Stats */}
          <div className="lg:col-span-3 grid md:grid-cols-4 gap-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-2">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Users className="h-5 w-5 text-purple-600" />
                </div>
                <Badge variant="outline" className="text-xs">Total</Badge>
              </div>
              <p className="text-2xl font-bold text-slate-900">{allUsers.length}</p>
              <p className="text-sm text-slate-600">Total Users</p>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-2">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FolderKanban className="h-5 w-5 text-blue-600" />
                </div>
                <Badge variant="outline" className="text-xs">All Projects</Badge>
              </div>
              <p className="text-2xl font-bold text-slate-900">{allProjects.length}</p>
              <p className="text-sm text-slate-600">Total Projects</p>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-2">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Activity className="h-5 w-5 text-green-600" />
                </div>
                <Badge className="bg-green-100 text-green-700 text-xs">Active</Badge>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {allProjects.filter(p => p.status === 'active').length}
              </p>
              <p className="text-sm text-slate-600">Active Projects</p>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-2">
                <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-amber-600" />
                </div>
                <Badge variant="outline" className="text-xs">This Month</Badge>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {allProjects.filter(p => {
                  const created = new Date(p.created_at);
                  const now = new Date();
                  return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
                }).length}
              </p>
              <p className="text-sm text-slate-600">New Projects</p>
            </Card>
          </div>

          {/* Users Section */}
          <div className="lg:col-span-2">
            <Card className="p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-4">All Users</h2>

              {allUsers.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                  <p className="text-slate-600">No users yet</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Add users in Supabase dashboard
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {allUsers.map((user: any) => (
                    <div key={user.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <Mail className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{user.full_name || user.email}</p>
                          <p className="text-sm text-slate-500">{user.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {user.is_admin && (
                          <Badge className="bg-purple-100 text-purple-700 text-xs">Admin</Badge>
                        )}
                        <Badge variant="outline" className="text-xs">
                          {user.user_type}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* All Projects Section */}
          <div className="lg:col-span-1">
            <Card className="p-6">
              <h3 className="font-bold text-slate-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <a href="https://app.supabase.com" target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="w-full justify-start">
                    <Users className="h-4 w-4 mr-2" />
                    Manage Users
                  </Button>
                </a>
                <Link href="/dashboard/client">
                  <Button variant="outline" className="w-full justify-start">
                    <FolderKanban className="h-4 w-4 mr-2" />
                    My Projects
                  </Button>
                </Link>
                <Button variant="outline" className="w-full justify-start" disabled>
                  <Settings className="h-4 w-4 mr-2" />
                  Platform Settings
                </Button>
              </div>
            </Card>

            <Card className="p-6 mt-6 bg-gradient-to-br from-purple-50 to-blue-50 border-purple-200">
              <h3 className="font-bold text-slate-900 mb-2 flex items-center">
                <Shield className="h-5 w-5 mr-2 text-purple-600" />
                Admin Access
              </h3>
              <p className="text-sm text-slate-600 mb-4">
                As an admin, you can view all users' projects and manage platform settings.
              </p>
              <ul className="text-xs text-slate-600 space-y-1">
                <li className="flex items-center">
                  <span className="text-green-600 mr-2">✓</span>
                  View all projects
                </li>
                <li className="flex items-center">
                  <span className="text-green-600 mr-2">✓</span>
                  Manage users (in Supabase)
                </li>
                <li className="flex items-center">
                  <span className="text-green-600 mr-2">✓</span>
                  Platform analytics
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
