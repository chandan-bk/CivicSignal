import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_SESSION_COOKIE,
  getCurrentUserProfile,
  registerDemoCitizen,
} from "@/lib/services/auth-service";
import { readDemoDb } from "@/lib/services/demo-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const authActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("login"),
    email: z.string().email(),
    password: z.string().min(6).optional(),
  }),
  z.object({
    action: z.literal("register"),
    fullName: z.string().trim().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(6).optional(),
  }),
  z.object({
    action: z.literal("demo_switch"),
    role: z.enum(["citizen", "administrator", "department_officer"]),
  }),
  z.object({
    action: z.literal("logout"),
  }),
]);

export async function GET() {
  const user = await getCurrentUserProfile();
  return NextResponse.json({
    user,
    mode: isSupabaseConfigured() ? "supabase" : "local_demo",
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = authActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid auth request." },
        { status: 400 }
      );
    }

    const payload = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Supabase client unavailable." },
          { status: 500 }
        );
      }

      if (payload.action === "logout") {
        await supabase.auth.signOut();
        return NextResponse.json({ ok: true, user: null });
      }

      if (payload.action === "demo_switch") {
        return NextResponse.json(
          {
            error:
              "Instant demo role switching is disabled when connected to live Supabase Auth.",
          },
          { status: 403 }
        );
      }

      if (payload.action === "login") {
        if (!payload.password) {
          return NextResponse.json(
            { error: "Password is required." },
            { status: 400 }
          );
        }
        const { error } = await supabase.auth.signInWithPassword({
          email: payload.email,
          password: payload.password,
        });
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 401 });
        }
        const user = await getCurrentUserProfile();
        return NextResponse.json({ ok: true, user });
      }

      if (payload.action === "register") {
        if (!payload.password) {
          return NextResponse.json(
            { error: "Password is required (minimum 6 characters)." },
            { status: 400 }
          );
        }
        const { error } = await supabase.auth.signUp({
          email: payload.email,
          password: payload.password,
          options: {
            data: { full_name: payload.fullName },
          },
        });
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
        const user = await getCurrentUserProfile();
        return NextResponse.json({
          ok: true,
          user,
          message:
            user
              ? "Account created and signed in."
              : "Account created. Please check your email to confirm before signing in.",
        });
      }
    }

    // Local Demo Mode authentication (when Supabase env vars are not yet configured)
    if (payload.action === "logout") {
      const res = NextResponse.json({ ok: true, user: null });
      res.cookies.delete(DEMO_SESSION_COOKIE);
      return res;
    }

    const db = readDemoDb();

    if (payload.action === "demo_switch") {
      const target = db.profiles.find((p) => p.role === payload.role);
      if (!target) {
        return NextResponse.json(
          { error: "Demo role profile not found." },
          { status: 404 }
        );
      }
      const res = NextResponse.json({ ok: true, user: target });
      res.cookies.set(DEMO_SESSION_COOKIE, target.id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    if (payload.action === "login") {
      const target = db.profiles.find(
        (p) => p.email.toLowerCase() === payload.email.trim().toLowerCase()
      );
      if (!target) {
        return NextResponse.json(
          {
            error:
              "Account not found in local demo store. Register a new citizen account or use a demo role.",
          },
          { status: 401 }
        );
      }
      const res = NextResponse.json({ ok: true, user: target });
      res.cookies.set(DEMO_SESSION_COOKIE, target.id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    if (payload.action === "register") {
      const created = registerDemoCitizen(payload.fullName, payload.email);
      const res = NextResponse.json({ ok: true, user: created });
      res.cookies.set(DEMO_SESSION_COOKIE, created.id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Authentication request failed.",
      },
      { status: 500 }
    );
  }
}
