"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Settings,
  LogOut,
  Users,
  Briefcase,
  Activity,
  Search,
  Shield,
  AlertCircle,
  Building2,
  Mail,
  Clock,
  FolderKanban,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import type { ClientProfile } from "@/lib/admin";
import type { Project } from "@/lib/supabase";

const stageLabel = (s: Project["current_stage"]) =>
  s === "research" ? "Research" :
  s === "analytics" ? "Analytics" :
  s === "strategy" ? "Analytics & Strategy" :
  s === "message_frameworks" ? "Message Frameworks" :
  "Copy Generation";

const statusColor = (status: string) =>
  status === "active" ? "bg-green-100 text-green-700" :
  status === "completed" ? "bg-blue-100 text-blue-700" :
  status === "archived" ? "bg-amber-100 text-amber-700" :
  "bg-slate-100 text-slate-600";

export default function ConsultantDashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [consultantName, setConsultantName] = useState("");
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const { getCurrentUser, getUserProfile } = await import("@/lib/auth");
        const user = await getCurrentUser();
        if (!user) {
          window.location.href = "/login";
          return;
        }

        let admin = false;
        try {
          const profile = await getUserProfile(user.id);
          admin = !!profile?.is_admin;
          setConsultantName(profile?.full_name || user.email?.split("@")[0] || "Consultant");
        } catch {
          setConsultantName(user.email?.split("@")[0] || "Consultant");
        }
        setIsAdmin(admin);

        if (!admin) {
          setIsLoading(false);
          return;
        }

        // Admin: load all clients + projects
        const { getAllClients, getAllProjects } = await import("@/lib/admin");
        try {
          const [clientList, projectList] = await Promise.all([
            getAllClients(),
            getAllProjects(),
          ]);
          setClients(clientList);
          setProjects(projectList);
        } catch (err: any) {
          console.error("Consultant data load failed:", err);
          // Most likely the RPC / admin SQL hasn't been run yet
          setNeedsSetup(true);
        }
      } catch (err) {
        console.error("Consultant dashboard error:", err);
        window.location.href = "/login";
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const projectsByClient = useMemo(() => {
    const map: Record<string, Project[]> = {};
    for (const p of projects) {
      (map[p.user_id] ||= []).push(p);
    }
    return map;
  }, [projects]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      [c.full_name, c.company, c.email].filter(Boolean).some((v) => v!.toLowerCase().includes(q))
    );
  }, [clients, search]);

  const activeProjects = projects.filter((p) => p.status === "active").length;
  const clientsWithProjects = clients.filter((c) => (projectsByClient[c.id]?.length || 0) > 0).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50">
      {/* Header */}
      <header className="border-b bg-white/95 backdrop-blur sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <div className="flex items-center cursor-pointer group">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg"
                    style={{ background: "linear-gradient(135deg, #1DD1A1 0%, #1BC4B2 100%)" }}>
                    <Sparkles className="h-5 w-5 text-white group-hover:rotate-12 transition-transform duration-300" />
                  </div>
                </div>
              </Link>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-bold text-slate-900">Consultant Dashboard</h1>
                  {isAdmin && (
                    <Badge className="bg-purple-100 text-purple-700">
                      <Shield className="h-3 w-3 mr-1" />
                      Consultant
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-slate-600">Welcome back, {isLoading ? "..." : consultantName}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {isAdmin && !needsSetup && (
                <div className="relative hidden md:block">
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search clients..."
                    className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 text-sm w-64"
                  />
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                </div>
              )}
              <Link href="/dashboard/client">
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  My Dashboard
                </Button>
              </Link>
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

      <div className="container mx-auto px-4 py-8">
        {/* Loading */}
        {isLoading && (
          <Card className="p-12 text-center max-w-2xl mx-auto">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4" />
            <p className="text-slate-600">Loading consultant workspace...</p>
          </Card>
        )}

        {/* Not an admin/consultant */}
        {!isLoading && isAdmin === false && (
          <Card className="p-10 text-center max-w-2xl mx-auto">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="h-8 w-8 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Consultant access required</h2>
            <p className="text-slate-600 mb-6 max-w-md mx-auto">
              This area lets a consultant see all client accounts and their projects. Your account
              isn't marked as a consultant yet.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-left text-sm text-slate-600 mb-6">
              <p className="font-semibold text-slate-800 mb-2">To enable it (one time):</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Run <code className="bg-slate-200 px-1 rounded">supabase-consultant-view.sql</code> in the Supabase SQL Editor.</li>
                <li>Then run <code className="bg-slate-200 px-1 rounded">SELECT make_user_admin('your@email.com');</code></li>
                <li>Refresh this page.</li>
              </ol>
            </div>
            <Link href="/dashboard/client">
              <Button variant="outline">Back to My Dashboard</Button>
            </Link>
          </Card>
        )}

        {/* Admin but SQL not run yet */}
        {!isLoading && isAdmin && needsSetup && (
          <Card className="p-10 text-center max-w-2xl mx-auto">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="h-8 w-8 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">One setup step left</h2>
            <p className="text-slate-600 mb-6 max-w-md mx-auto">
              Your account is an admin, but the consultant data helpers aren't installed yet.
              Run <code className="bg-slate-200 px-1 rounded">supabase-consultant-view.sql</code> in your
              Supabase SQL Editor, then refresh.
            </p>
            <Button onClick={() => window.location.reload()}>Refresh</Button>
          </Card>
        )}

        {/* Real consultant view */}
        {!isLoading && isAdmin && !needsSetup && (
          <div className="max-w-6xl mx-auto">
            {/* Stats */}
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              <StatCard icon={<Users className="h-5 w-5 text-teal-600" />} bg="bg-teal-100" value={clients.length} label="Total Clients" />
              <StatCard icon={<Activity className="h-5 w-5 text-green-600" />} bg="bg-green-100" value={clientsWithProjects} label="Clients with Projects" />
              <StatCard icon={<Briefcase className="h-5 w-5 text-blue-600" />} bg="bg-blue-100" value={projects.length} label="Total Projects" />
              <StatCard icon={<FolderKanban className="h-5 w-5 text-purple-600" />} bg="bg-purple-100" value={activeProjects} label="Active Projects" />
            </div>

            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-900">All Clients</h2>
              <span className="text-sm text-slate-500">{filteredClients.length} shown</span>
            </div>

            {filteredClients.length === 0 ? (
              <Card className="p-12 text-center">
                <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600">
                  {clients.length === 0 ? "No client accounts yet." : "No clients match your search."}
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredClients.map((client) => {
                  const clientProjects = projectsByClient[client.id] || [];
                  return (
                    <Card key={client.id} className="p-6 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start space-x-4 flex-1 min-w-0">
                          <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-bold text-lg">
                              {(client.full_name || client.email || "?").charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center flex-wrap gap-2 mb-1">
                              <h3 className="text-lg font-bold text-slate-900">{client.full_name || "Unnamed"}</h3>
                              {client.is_admin && <Badge className="bg-purple-100 text-purple-700 text-xs">Consultant</Badge>}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                              {client.company && <span className="flex items-center"><Building2 className="h-3.5 w-3.5 mr-1" />{client.company}</span>}
                              <span className="flex items-center truncate"><Mail className="h-3.5 w-3.5 mr-1" />{client.email}</span>
                              <span className="flex items-center"><Briefcase className="h-3.5 w-3.5 mr-1" />{clientProjects.length} {clientProjects.length === 1 ? "project" : "projects"}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {clientProjects.length > 0 && (
                        <div className="space-y-2 pt-4 border-t border-slate-100">
                          {clientProjects.map((p) => (
                            <div key={p.id} className="flex items-center justify-between gap-3 bg-slate-50 rounded-lg px-4 py-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <p className="font-medium text-slate-900 truncate">{p.name}</p>
                                  <Badge className={`text-xs ${statusColor(p.status)}`}>{p.status}</Badge>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-slate-500">
                                  <span className="flex items-center"><Clock className="h-3 w-3 mr-1" />{stageLabel(p.current_stage)}</span>
                                  <span>{p.progress}% complete</span>
                                </div>
                              </div>
                              <Link href={`/project/${p.id}`}>
                                <Button variant="outline" size="sm">
                                  Open
                                  <ExternalLink className="h-3.5 w-3.5 ml-2" />
                                </Button>
                              </Link>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, bg, value, label }: { icon: React.ReactNode; bg: string; value: number; label: string }) {
  return (
    <Card className="p-6">
      <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center mb-3`}>{icon}</div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-sm text-slate-600">{label}</p>
    </Card>
  );
}
