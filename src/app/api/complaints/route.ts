import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/services/auth-service";
import { createComplaint, listComplaints } from "@/lib/services/civic-service";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import {
  createComplaintSchema,
  validateImageFile,
} from "@/lib/validation/schemas";

export async function GET(request: NextRequest) {
  const user = await getCurrentUserProfile();
  const params = request.nextUrl.searchParams;

  const complaints = await listComplaints(user, {
    search: params.get("search") ?? undefined,
    category: params.get("category") ?? undefined,
    priority: params.get("priority") ?? undefined,
    status: params.get("status") ?? undefined,
    sort:
      (params.get("sort") as "newest" | "severity" | "oldest" | null) ??
      "newest",
    mineOnly: params.get("mine") === "1",
  });

  return NextResponse.json({ complaints });
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to submit a civic complaint." },
        { status: 401 }
      );
    }

    const rate = checkRateLimit(`submit:${user.id}`, 12, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Submission rate limit reached. Please retry in ${rate.retryAfterSeconds}s.`,
        },
        { status: 429 }
      );
    }

    const contentType = request.headers.get("content-type") ?? "";
    let rawInput: Record<string, unknown> = {};
    let uploadedImage: {
      buffer: Buffer;
      mimeType: string;
      name: string;
      size: number;
    } | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const latRaw = formData.get("latitude");
      const lngRaw = formData.get("longitude");
      const latNum =
        typeof latRaw === "string" && latRaw.trim() !== ""
          ? Number(latRaw)
          : null;
      const lngNum =
        typeof lngRaw === "string" && lngRaw.trim() !== ""
          ? Number(lngRaw)
          : null;

      rawInput = {
        title: formData.get("title"),
        description: formData.get("description"),
        category: formData.get("category"),
        address: formData.get("address"),
        latitude: Number.isFinite(latNum) ? latNum : null,
        longitude: Number.isFinite(lngNum) ? lngNum : null,
      };

      const file = formData.get("image");
      if (file && file instanceof File && file.size > 0) {
        const fileError = validateImageFile({
          size: file.size,
          type: file.type,
          name: file.name,
        });
        if (fileError) {
          return NextResponse.json({ error: fileError }, { status: 400 });
        }
        const arrayBuf = await file.arrayBuffer();
        uploadedImage = {
          buffer: Buffer.from(arrayBuf),
          mimeType: file.type,
          name: file.name,
          size: file.size,
        };
      }
    } else {
      rawInput = (await request.json()) as Record<string, unknown>;
    }

    const parsed = createComplaintSchema.safeParse(rawInput);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid complaint input.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const result = await createComplaint(parsed.data, uploadedImage, user);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to process complaint submission.",
      },
      { status: 500 }
    );
  }
}
