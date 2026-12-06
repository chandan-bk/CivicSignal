import { NextResponse } from "next/server";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import { getDashboardSummary } from "@/lib/services/civic-service";

export async function GET() {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAuthorityRole(user.role)) {
    return NextResponse.json(
      { error: "Forbidden: Authority dashboard access restricted." },
      { status: 403 }
    );
  }

  const summary = await getDashboardSummary(user);
  return NextResponse.json({ summary });
}
