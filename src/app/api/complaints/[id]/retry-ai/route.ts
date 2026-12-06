import { NextRequest, NextResponse } from "next/server";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import { retryAiAnalysis } from "@/lib/services/civic-service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAuthorityRole(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const result = await retryAiAnalysis(id, user);
    return NextResponse.json(result, { status: result.ok ? 200 : 503 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Retry failed." },
      { status: 400 }
    );
  }
}
