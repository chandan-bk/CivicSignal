"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, User, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function AuthPanel({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login"
            ? { action: "login", email, password }
            : { action: "register", fullName, email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      if (data.message && !data.user) {
        setInfo(data.message);
        return;
      }
      const role = data.user?.role;
      window.location.assign(
        role === "administrator" || role === "department_officer"
          ? "/dashboard"
          : "/citizen"
      );
    } catch {
      setError("Network error during authentication.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoSwitch(
    role: "citizen" | "administrator" | "department_officer"
  ) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "demo_switch", role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to activate demo profile.");
        return;
      }
      window.location.assign(role === "citizen" ? "/citizen" : "/dashboard");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl grid grid-cols-1 gap-6 md:grid-cols-2 items-start py-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <Badge variant={supabaseConfigured ? "default" : "high"}>
              {supabaseConfigured ? "Supabase Auth" : "Local Demo Auth"}
            </Badge>
            <Lock className="h-4 w-4 text-[#b9f33d]" />
          </div>
          <CardTitle className="text-lg pt-2">
            {mode === "login" ? "Sign in to CivicSignal" : "Create Citizen Account"}
          </CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Access your citizen complaint tracker or municipal command role."
              : "New registrations receive standard Citizen permissions enforced by RLS."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid grid-cols-2 rounded-md border border-[#22322b] bg-[#0d1412] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded py-1.5 text-xs font-medium cursor-pointer ${
                mode === "login"
                  ? "bg-[#172821] text-[#b9f33d]"
                  : "text-[#98aba2]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded py-1.5 text-xs font-medium cursor-pointer ${
                mode === "register"
                  ? "bg-[#172821] text-[#b9f33d]"
                  : "text-[#98aba2]"
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  required
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@city.gov or resident@email.com"
                required
              />
            </div>

            {supabaseConfigured && (
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                />
              </div>
            )}

            {error && (
              <div className="rounded-md border border-red-500/35 bg-red-500/10 p-2.5 text-xs text-red-300">
                {error}
              </div>
            )}
            {info && (
              <div className="rounded-md border border-[#b9f33d]/35 bg-[#b9f33d]/10 p-2.5 text-xs text-[#b9f33d]">
                {info}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? "Authenticating..."
                : mode === "login"
                  ? "Sign In"
                  : "Register Citizen Account"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-[#24382f] bg-[#101815]">
        <CardHeader>
          <CardTitle className="text-base">
            {supabaseConfigured
              ? "Role-Based Access Control"
              : "Demonstration Role Profiles"}
          </CardTitle>
          <CardDescription>
            {supabaseConfigured
              ? "Supabase PostgreSQL Row Level Security enforces permissions per user role."
              : "Supabase credentials are not configured yet. Test any role instantly in the Local Demo Store:"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!supabaseConfigured ? (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoSwitch("citizen")}
                className="w-full text-left rounded-lg border border-[#24362e] bg-[#0e1513] p-3.5 hover:border-[#b9f33d]/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-[#f1f5f3]">
                    <User className="h-4 w-4 text-[#b9f33d]" />
                    Citizen Reporter
                  </span>
                  <Badge variant="default">citizen</Badge>
                </div>
                <p className="mt-1 text-xs text-[#98aba2]">
                  Submit complaints, attach photos, capture GPS, and track personal submissions.
                </p>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoSwitch("administrator")}
                className="w-full text-left rounded-lg border border-[#24362e] bg-[#0e1513] p-3.5 hover:border-[#b9f33d]/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-[#f1f5f3]">
                    <ShieldCheck className="h-4 w-4 text-amber-400" />
                    City Operations Administrator
                  </span>
                  <Badge variant="high">administrator</Badge>
                </div>
                <p className="mt-1 text-xs text-[#98aba2]">
                  Full command center, AI triage overrides, duplicate review, and department routing.
                </p>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoSwitch("department_officer")}
                className="w-full text-left rounded-lg border border-[#24362e] bg-[#0e1513] p-3.5 hover:border-[#b9f33d]/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-[#f1f5f3]">
                    <Wrench className="h-4 w-4 text-sky-400" />
                    Department Field Officer
                  </span>
                  <Badge variant="secondary">department_officer</Badge>
                </div>
                <p className="mt-1 text-xs text-[#98aba2]">
                  Inspect assigned work orders, update field status, and record resolution notes.
                </p>
              </button>
            </>
          ) : (
            <div className="space-y-2.5 text-xs text-[#98aba2]">
              <p>
                • <strong className="text-[#f1f5f3]">Citizen:</strong> Can submit reports, upload
                images to private storage, and read only their own private submissions.
              </p>
              <p>
                • <strong className="text-[#f1f5f3]">Department Officer:</strong> Can inspect all
                municipal complaints, update field statuses, and log resolution history.
              </p>
              <p>
                • <strong className="text-[#f1f5f3]">Administrator:</strong> Full command center,
                department management, duplicate resolution, and manual AI overrides.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
