import React, { Suspense } from "react";
import { ServerShell } from "@/components/layout/server-shell";
import { AuthPanel } from "@/components/auth/auth-panel";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading sign in...
        </div>
      }
    >
      <ServerShell>
        <AuthPanel supabaseConfigured={isSupabaseConfigured()} />
      </ServerShell>
    </Suspense>
  );
}
