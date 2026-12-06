import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserProfile } from "@/lib/services/auth-service";
import {
  listNotifications,
  markNotificationRead,
} from "@/lib/services/civic-service";

export async function GET() {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ notifications: [] });
  }
  const notifications = await listNotifications(user);
  return NextResponse.json({ notifications });
}

const markSchema = z.object({
  id: z.string().min(1),
});

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const parsed = markSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notification ID" }, { status: 400 });
  }
  await markNotificationRead(parsed.data.id, user);
  return NextResponse.json({ ok: true });
}
