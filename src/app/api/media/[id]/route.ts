import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import { DEMO_UPLOADS_DIR, readDemoDb } from "@/lib/services/demo-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUserProfile();
  const db = readDemoDb();
  const media = db.media.find((m) => m.id === id);
  if (!media) {
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
  }

  const complaint = db.complaints.find((c) => c.id === media.complaint_id);
  const canAccess =
    isAuthorityRole(user?.role) ||
    complaint?.is_demo ||
    (user && complaint?.user_id === user.id);

  if (!canAccess) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const resolvedPath = path.resolve(media.storage_path);
  const uploadsRoot = path.resolve(DEMO_UPLOADS_DIR);
  if (!resolvedPath.startsWith(uploadsRoot) || !fs.existsSync(resolvedPath)) {
    return NextResponse.json({ error: "File unavailable" }, { status: 404 });
  }

  const fileBuffer = fs.readFileSync(resolvedPath);
  return new NextResponse(fileBuffer, {
    headers: {
      "Content-Type": media.media_type || "image/jpeg",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
