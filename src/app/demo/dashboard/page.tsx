"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  ArrowRight,
  BarChart3,
  FileText,
  Grid3X3,
  MessageSquare,
  Clock,
  Users,
  Target,
  LogIn
} from "lucide-react";
import Link from "next/link";

const mockProjects = [
  {
    id: "demo-messagestack",
    name: "MessageStack Platform Messaging",
    status: "active" as const,
    progress: 75,
    lastUpdated: new Date(Date.now() - 7200000),
    stage: "Copy Generation"
  }
];

export default function DemoDashboard() {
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
                <h1 className="text-xl font-bold text-slate-900">Demo Dashboard</h1>
                <p className="text-sm text-slate-600">Explore with sample data</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Link href="/login">
                <Button className="text-white" style={{background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)'}}>
                  <LogIn className="h-4 w-4 mr-2" />
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Demo Banner */}
      <div className="bg-gradient-to-r from-teal-500 to-blue-600 text-white py-3">
        <div className="container mx-auto px-4">
          <p className="text-center text-sm font-medium">
            🎭 Demo Mode - Exploring with sample data • <Link href="/login" className="underline hover:no-underline">Sign in for real account</Link>
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Stats */}
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                    <FileText className="h-5 w-5 text-teal-600" />
                  </div>
                  <Badge variant="outline" className="text-xs">Demo</Badge>
                </div>
                <p className="text-2xl font-bold text-slate-900">1</p>
                <p className="text-sm text-slate-600">Demo Project</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Target className="h-5 w-5 text-blue-600" />
                  </div>
                  <Badge className="bg-green-100 text-green-700 text-xs">Sample Data</Badge>
                </div>
                <p className="text-2xl font-bold text-slate-900">75%</p>
                <p className="text-sm text-slate-600">Progress</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <MessageSquare className="h-5 w-5 text-purple-600" />
                  </div>
                  <Badge variant="outline" className="text-xs">Demo</Badge>
                </div>
                <p className="text-2xl font-bold text-slate-900">12</p>
                <p className="text-sm text-slate-600">Assets Created</p>
              </Card>
            </div>

            {/* Projects */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-slate-900">Demo Project</h2>
                <Badge className="bg-teal-100 text-teal-700">MessageStack Platform</Badge>
              </div>

              <div className="space-y-4">
                {mockProjects.map(project => (
                  <Card key={project.id} className="p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-bold text-slate-900">{project.name}</h3>
                          <Badge className="text-xs bg-green-100 text-green-700">
                            {project.status}
                          </Badge>
                        </div>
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
                    </div>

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

                    <div className="flex items-center space-x-4 mt-4 pt-4 border-t border-slate-100">
                      <Link href="/project/demo/research">
                        <Button variant="ghost" size="sm" className="text-xs">
                          <Users className="h-3 w-3 mr-1" />
                          Research
                        </Button>
                      </Link>
                      <Link href="/project/demo/analytics">
                        <Button variant="ghost" size="sm" className="text-xs">
                          <BarChart3 className="h-3 w-3 mr-1" />
                          Strategy
                        </Button>
                      </Link>
                      <Link href="/project/demo/message-grid">
                        <Button variant="ghost" size="sm" className="text-xs">
                          <Grid3X3 className="h-3 w-3 mr-1" />
                          Frameworks
                        </Button>
                      </Link>
                      <Link href="/project/demo/copy-engine">
                        <Button variant="ghost" size="sm" className="text-xs">
                          <MessageSquare className="h-3 w-3 mr-1" />
                          Content
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Quick Actions */}
            <Card className="p-6">
              <h3 className="font-bold text-slate-900 mb-4">Explore Features</h3>
              <div className="space-y-2">
                <Link href="/project/demo/research">
                  <Button variant="outline" className="w-full justify-start">
                    <Users className="h-4 w-4 mr-2" />
                    Research and Insights
                  </Button>
                </Link>
                <Link href="/project/demo/analytics">
                  <Button variant="outline" className="w-full justify-start">
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Analytics and Strategy
                  </Button>
                </Link>
                <Link href="/project/demo/message-grid">
                  <Button variant="outline" className="w-full justify-start">
                    <Grid3X3 className="h-4 w-4 mr-2" />
                    Message Frameworks
                  </Button>
                </Link>
                <Link href="/project/demo/copy-engine">
                  <Button variant="outline" className="w-full justify-start">
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Copy and Content
                  </Button>
                </Link>
              </div>
            </Card>

            {/* CTA */}
            <Card className="p-6 bg-gradient-to-br from-teal-50 to-blue-50 border-teal-200">
              <h3 className="font-bold text-slate-900 mb-2">Ready to get started?</h3>
              <p className="text-sm text-slate-600 mb-4">
                Sign in to create real projects and save your work.
              </p>
              <Link href="/login">
                <Button className="w-full text-white" style={{background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)'}}>
                  Sign In
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
