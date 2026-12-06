import React from "react";
import { isGeminiConfigured } from "@/lib/ai/gemini-analyzer";
import { getCurrentUserProfile } from "@/lib/services/auth-service";
import { listNotifications } from "@/lib/services/civic-service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AppShell } from "./app-shell";

export async function ServerShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUserProfile();
  const notifications = user ? await listNotifications(user) : [];

  return (
    <AppShell
      user={user}
      supabaseConfigured={isSupabaseConfigured()}
      geminiConfigured={isGeminiConfigured()}
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
