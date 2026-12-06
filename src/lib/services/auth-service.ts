import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";
import { readDemoDb, writeDemoDb } from "@/lib/services/demo-store";
import type { UserProfile, UserRole } from "@/types/civic";
import crypto from "node:crypto";

export const DEMO_SESSION_COOKIE = "civicsignal_demo_uid";

export function isAuthorityRole(role?: UserRole | null): boolean {
  return role === "administrator" || role === "department_officer";
}

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const uid = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
    if (!uid) return null;
    const db = readDemoDb();
    return db.profiles.find((p) => p.id === uid) ?? null;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const adminClient = createAdminSupabaseClient();
  const reader = adminClient ?? supabase;
  const { data: profile } = await reader
    .from("profiles")
    .select("id, full_name, email, role, department_id, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) {
    return profile as UserProfile;
  }

  // Fallback if trigger hasn't populated profile yet
  return {
    id: user.id,
    full_name:
      (user.user_metadata?.full_name as string | undefined) ||
      user.email?.split("@")[0] ||
      "Citizen",
    email: user.email ?? "",
    role: "citizen",
    department_id: null,
    created_at: user.created_at ?? new Date().toISOString(),
  };
}

export function registerDemoCitizen(
  fullName: string,
  email: string
): UserProfile {
  const db = readDemoDb();
  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.profiles.find(
    (p) => p.email.toLowerCase() === normalizedEmail
  );
  if (existing) {
    return existing;
  }

  const created: UserProfile = {
    id: crypto.randomUUID(),
    full_name: fullName.trim(),
    email: normalizedEmail,
    role: "citizen",
    department_id: null,
    created_at: new Date().toISOString(),
  };
  db.profiles.push(created);
  writeDemoDb(db);
  return created;
}
