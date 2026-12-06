import { NextResponse } from "next/server";
import { isGeminiConfigured } from "@/lib/ai/gemini-analyzer";
import { getCurrentUserProfile } from "@/lib/services/auth-service";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  const user = await getCurrentUserProfile();
  return NextResponse.json({
    ok: true,
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: isGeminiConfigured(),
    user,
  });
}
