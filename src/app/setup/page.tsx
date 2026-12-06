import React, { Suspense } from "react";
import { CheckCircle2, AlertTriangle, Database, KeyRound, Shield } from "lucide-react";
import { ServerShell } from "@/components/layout/server-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { isGeminiConfigured } from "@/lib/ai/gemini-analyzer";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/config";

export default function SetupPage() {
  const supabaseOk = isSupabaseConfigured();
  const serviceRoleOk = isServiceRoleConfigured();
  const geminiOk = isGeminiConfigured();

  const checks = [
    {
      name: "NEXT_PUBLIC_SUPABASE_URL & ANON_KEY",
      ok: supabaseOk,
      detail: supabaseOk
        ? "Connected to Supabase PostgreSQL, Auth, and Storage."
        : "Not configured — running in Local Demo Store mode with labeled sample data.",
    },
    {
      name: "SUPABASE_SERVICE_ROLE_KEY (Server-side only)",
      ok: serviceRoleOk,
      detail: serviceRoleOk
        ? "Configured for server-side AI persistence and signed storage URLs."
        : "Optional for local demo; required for server-side privileged writes in production.",
    },
    {
      name: "GEMINI_API_KEY (Server-side only)",
      ok: geminiOk,
      detail: geminiOk
        ? "Google Gemini multimodal triage is active."
        : "Not configured — submissions succeed with AI status marked Pending and rule-based preliminary scoring.",
    },
  ];

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading setup status...
        </div>
      }
    >
      <ServerShell>
        <div className="mx-auto max-w-4xl space-y-6">
          <div>
            <h1 className="text-xl font-semibold text-[#f1f5f3]">
              Environment & Infrastructure Setup
            </h1>
            <p className="text-xs text-[#98aba2] mt-1">
              Live status of Supabase PostgreSQL, Storage, RLS, and Google Gemini AI credentials.
              All API keys remain strictly server-side.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {checks.map((item) => (
              <Card key={item.name}>
                <CardContent className="flex items-start justify-between gap-4 pt-5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {item.ok ? (
                        <CheckCircle2 className="h-4 w-4 text-[#b9f33d]" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-400" />
                      )}
                      <span className="font-mono text-xs font-semibold text-[#f1f5f3]">
                        {item.name}
                      </span>
                    </div>
                    <p className="text-xs text-[#98aba2] pl-6">{item.detail}</p>
                  </div>
                  <Badge variant={item.ok ? "default" : "high"}>
                    {item.ok ? "Configured" : "Pending"}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-[#b9f33d]" />
                  Supabase Migration Order
                </CardTitle>
                <CardDescription>
                  Execute these SQL files in order in your Supabase SQL Editor:
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs font-mono text-[#c7d4cd]">
                <div>1. supabase/migrations/001_initial_schema.sql</div>
                <div>2. supabase/migrations/002_rls_policies.sql</div>
                <div>3. supabase/migrations/003_storage_and_triggers.sql</div>
                <div>4. supabase/seed.sql (labeled sample data)</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#b9f33d]" />
                  Required .env.local Variables
                </CardTitle>
                <CardDescription>
                  Copy .env.example to .env.local and fill in your credentials:
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs font-mono text-[#98aba2] space-y-1.5">
                <div>NEXT_PUBLIC_SUPABASE_URL=...</div>
                <div>NEXT_PUBLIC_SUPABASE_ANON_KEY=...</div>
                <div>SUPABASE_SERVICE_ROLE_KEY=...</div>
                <div>GEMINI_API_KEY=...</div>
                <div>GEMINI_MODEL=gemini-2.5-flash</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#b9f33d]" />
                Security & Reliability Guarantees
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-[#98aba2]">
              <div>• Gemini API & Service Role keys never ship to the browser.</div>
              <div>• Private Storage bucket uses per-user folder RLS + signed URLs.</div>
              <div>• All payloads validated with Zod and image MIME/size guards.</div>
              <div>• AI failures degrade gracefully: complaints save as AI Pending.</div>
            </CardContent>
          </Card>
        </div>
      </ServerShell>
    </Suspense>
  );
}
