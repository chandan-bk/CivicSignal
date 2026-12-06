import { NextRequest, NextResponse } from "next/server";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import {
  getComplaintById,
  updateComplaintAsAuthority,
} from "@/lib/services/civic-service";
import { updateComplaintSchema } from "@/lib/validation/schemas";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUserProfile();
  const complaint = await getComplaintById(id, user);

  if (!complaint) {
    return NextResponse.json(
      { error: "Complaint not found or access denied." },
      { status: 404 }
    );
  }

  return NextResponse.json({ complaint });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAuthorityRole(user.role)) {
      return NextResponse.json(
        { error: "Forbidden: Authority credentials required." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateComplaintSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
        { status: 400 }
      );
    }

    const updated = await updateComplaintAsAuthority(id, parsed.data, user);
    return NextResponse.json({ complaint: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to update complaint.",
      },
      { status: 400 }
    );
  }
}
