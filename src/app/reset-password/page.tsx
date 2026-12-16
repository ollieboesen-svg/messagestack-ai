"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sparkles, Lock, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle } from "lucide-react";
import Link from "next/link";

type Status = "checking" | "ready" | "invalid" | "done";

export default function ResetPasswordPage() {
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;

    // If the link was expired/invalid, Supabase puts an error in the URL hash
    if (typeof window !== "undefined" && window.location.hash.includes("error")) {
      setStatus("invalid");
      return;
    }

    async function init() {
      const { supabase } = await import("@/lib/supabase");

      // Fires when Supabase processes the recovery token from the URL
      const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
        if (!mounted) return;
        if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
          setStatus("ready");
        }
      });

      // The hash may already be processed by the time we attach the listener
      const { data: { session } } = await supabase.auth.getSession();
      if (mounted && session) setStatus("ready");

      // Give the client a moment to process the URL; otherwise mark invalid
      setTimeout(() => {
        if (mounted) setStatus((prev) => (prev === "checking" ? "invalid" : prev));
      }, 3000);

      return () => sub.subscription.unsubscribe();
    }

    const cleanup = init();
    return () => {
      mounted = false;
      cleanup.then((fn) => fn && fn());
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match. Please re-enter them.");
      return;
    }
    setSaving(true);
    try {
      const { updatePassword } = await import("@/lib/auth");
      await updatePassword(password);
      setStatus("done");
    } catch (err: any) {
      console.error("Update password error:", err);
      setError(err?.message || "Couldn't update your password. Please request a new link.");
    } finally {
      setSaving(false);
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
              style={{ background: "linear-gradient(135deg, #1DD1A1 0%, #1BC4B2 100%)" }}
            >
              <Sparkles className="h-6 w-6 text-white group-hover:rotate-12 transition-transform duration-300" />
            </div>
            <span className="text-2xl font-bold text-slate-900">MessageStack</span>
          </div>
        </Link>

        <Card className="p-8">
          {/* Checking the recovery link */}
          {status === "checking" && (
            <div className="text-center py-6">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600 mx-auto mb-4" />
              <p className="text-slate-600">Verifying your reset link...</p>
            </div>
          )}

          {/* Invalid / expired */}
          {status === "invalid" && (
            <div className="text-center">
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="h-8 w-8 text-amber-600" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">Link expired or invalid</h1>
              <p className="text-slate-600 mb-6">
                This password reset link is no longer valid. Request a fresh one and try again.
              </p>
              <Link href="/forgot-password">
                <Button className="w-full text-white" style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}>
                  Request a new link
                </Button>
              </Link>
            </div>
          )}

          {/* Success */}
          {status === "done" && (
            <div className="text-center">
              <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-teal-600" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">Password updated</h1>
              <p className="text-slate-600 mb-6">
                Your password has been changed. You're all set.
              </p>
              <Link href="/dashboard/client">
                <Button className="w-full text-white" style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}>
                  Go to dashboard
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </Link>
            </div>
          )}

          {/* Ready — show the new password form */}
          {status === "ready" && (
            <>
              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold text-slate-900 mb-2">Set a new password</h1>
                <p className="text-slate-600">Choose a strong password for your account.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center text-sm text-red-700">
                    <AlertCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">New password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full pl-11 pr-11 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Confirm new password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full text-white py-3"
                  style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
                  disabled={saving || !password || !confirm}
                >
                  {saving ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      Update password
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
