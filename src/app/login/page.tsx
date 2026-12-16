"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Play,
  Check
} from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSupabaseReady, setIsSupabaseReady] = useState(true);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");

  // Check if Supabase is configured on mount
  useEffect(() => {
    async function checkSupabase() {
      try {
        const { isSupabaseConfigured } = await import("@/lib/supabase");
        const configured = isSupabaseConfigured();
        setIsSupabaseReady(configured === true);
      } catch (err) {
        setIsSupabaseReady(false);
      }
    }
    checkSupabase();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNeedsConfirmation(false);
    setResendState("idle");
    setIsLoading(true);

    try {
      // Import signIn from auth library
      const { signIn } = await import("@/lib/auth");

      // Attempt to sign in
      await signIn({ email, password });

      // Redirect to client dashboard on success
      window.location.href = "/dashboard/client";
    } catch (error: any) {
      console.error("Login error:", error);

      const code = error?.code || error?.error_code;
      const message: string = error?.message || "";

      // Check if it's a Supabase configuration error
      if (message.includes('Supabase is not configured')) {
        setError(
          '⚠️ Setup Required: Supabase backend is not configured yet. ' +
          'Please follow the setup guide in QUICKSTART_AUTH.md to enable real authentication.'
        );
      } else if (code === 'email_not_confirmed' || message.toLowerCase().includes('email not confirmed')) {
        // Account exists but email hasn't been verified yet
        setNeedsConfirmation(true);
        setError("");
      } else {
        setError(message || "Invalid email or password. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email) return;
    setResendState("sending");
    try {
      const { resendConfirmation } = await import("@/lib/auth");
      await resendConfirmation(email);
      setResendState("sent");
    } catch (err: any) {
      console.error("Resend confirmation error:", err);
      setResendState("idle");
      setError(err?.message || "Could not resend the confirmation email. Please try again.");
    }
  };

  const handleDemoLogin = async (type: 'client' | 'consultant') => {
    setIsLoading(true);

    // Try to login with demo account
    // Demo credentials: demo@messagestack.ai / demo123456
    try {
      const { signIn } = await import("@/lib/auth");
      await signIn({
        email: "demo@messagestack.ai",
        password: "demo123456"
      });
      window.location.href = type === 'client' ? '/dashboard/client' : '/dashboard/consultant';
    } catch (error) {
      // Demo account doesn't exist yet
      alert("Demo account not set up yet. Please create a demo account with email: demo@messagestack.ai and password: demo123456, or sign up with your own account.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <Link href="/">
          <div className="flex items-center justify-center mb-8 cursor-pointer group">
            <div
              className="w-12 h-12 rounded-lg flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg mr-3"
              style={{
                background: "linear-gradient(135deg, #1DD1A1 0%, #1BC4B2 100%)"
              }}
            >
              <Sparkles className="h-6 w-6 text-white group-hover:rotate-12 transition-transform duration-300" />
            </div>
            <span className="text-2xl font-bold text-slate-900">MessageStack</span>
          </div>
        </Link>

        <Card className="p-8">
          {/* Setup Warning Banner */}
          {!isSupabaseReady && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-amber-900 text-sm mb-1">
                    ⚠️ Backend Setup Required
                  </h3>
                  <p className="text-xs text-amber-800 mb-2">
                    Real authentication is not configured yet. Follow <code className="bg-amber-100 px-1 py-0.5 rounded">QUICKSTART_AUTH.md</code> to set up Supabase.
                  </p>
                  <p className="text-xs text-amber-700">
                    For now, use the "Try Demo" buttons below to explore the platform with sample data.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Welcome back</h1>
            <p className="text-slate-600">Sign in to your account to continue</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center text-sm text-red-700">
                <AlertCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                {error}
              </div>
            )}

            {needsConfirmation && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-start space-x-3">
                  <Mail className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-amber-900 text-sm mb-1">
                      Confirm your email to continue
                    </h3>
                    <p className="text-xs text-amber-800 mb-3">
                      We sent a confirmation link to <strong>{email}</strong>. Click it to
                      activate your account, then sign in here.
                    </p>
                    {resendState === "sent" ? (
                      <p className="text-xs font-medium text-teal-700 flex items-center">
                        <Check className="h-3.5 w-3.5 mr-1" />
                        Confirmation email sent — check your inbox.
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendConfirmation}
                        disabled={resendState === "sending"}
                        className="text-xs font-semibold text-amber-900 underline hover:text-amber-700 disabled:opacity-60"
                      >
                        {resendState === "sending" ? "Sending..." : "Resend confirmation email"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <Link href="/forgot-password" className="text-sm text-teal-600 hover:text-teal-700">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  required
                />
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="remember"
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <label htmlFor="remember" className="ml-2 block text-sm text-slate-700">
                Remember me for 30 days
              </label>
            </div>

            <Button
              type="submit"
              className="w-full text-white py-3"
              style={{background: 'linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)'}}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-5 w-5 ml-2" />
                </>
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600 mt-6">
            Need access?{' '}
            <a href="mailto:ollie@boesenandco.com" className="text-teal-600 hover:text-teal-700 font-medium">
              Contact us for an account
            </a>
          </p>
        </Card>

        {/* Demo Link */}
        <Card className="p-6 mt-6 bg-gradient-to-br from-teal-50 to-blue-50 border-teal-200">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 text-center">Want to Try First?</h3>
          <Link href="/demo/dashboard">
            <Button
              variant="outline"
              className="w-full bg-white hover:bg-teal-50 border-teal-200"
            >
              <Play className="h-4 w-4 mr-2" />
              Try Live Demo
            </Button>
          </Link>
          <p className="text-xs text-slate-600 text-center mt-3">
            Explore the platform with sample data - no login required
          </p>
        </Card>

        <p className="text-center text-xs text-slate-500 mt-6">
          By signing in, you agree to our{' '}
          <a href="#" className="text-teal-600 hover:underline">Terms of Service</a>
          {' '}and{' '}
          <a href="#" className="text-teal-600 hover:underline">Privacy Policy</a>
        </p>
      </div>
    </div>
  );
}
