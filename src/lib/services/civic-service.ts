import crypto from "node:crypto";
import { analyzeComplaintWithGemini } from "@/lib/ai/gemini-analyzer";
import { detectPotentialDuplicates } from "@/lib/ai/duplicate-detector";
import {
  computeExplainableSeverity,
  getDefaultDepartmentForCategory,
  SEVERITY_DISCLAIMER,
} from "@/lib/ai/severity-engine";
import {
  isAuthorityRole,
} from "@/lib/services/auth-service";
import {
  readDemoDb,
  saveDemoUpload,
  writeDemoDb,
} from "@/lib/services/demo-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";
import type { CreateComplaintInput, UpdateComplaintInput } from "@/lib/validation/schemas";
import type {
  AiAnalysis,
  CivicCategory,
  CivicNotification,
  ComplaintAssignment,
  ComplaintMedia,
  ComplaintRecord,
  ComplaintStatus,
  DashboardSummary,
  Department,
  DuplicateLink,
  DuplicateReviewStatus,
  PriorityLevel,
  StatusHistoryEntry,
  UserProfile,
} from "@/types/civic";

export interface ComplaintQueryFilters {
  search?: string;
  category?: string;
  priority?: string;
  status?: string;
  sort?: "newest" | "severity" | "oldest";
  mineOnly?: boolean;
}

function hydrateDemoComplaint(
  complaint: ComplaintRecord,
  db: ReturnType<typeof readDemoDb>
): ComplaintRecord {
  const media = db.media
    .filter((m) => m.complaint_id === complaint.id)
    .map((m) => ({
      ...m,
      signed_url: `/api/media/${m.id}`,
    }));

  const aiAnalyses = db.ai_analyses
    .filter((a) => a.complaint_id === complaint.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const assignments = db.assignments
    .filter((a) => a.complaint_id === complaint.id)
    .sort((a, b) => b.assigned_at.localeCompare(a.assigned_at));
  const latestAssignment = assignments[0] ?? null;
  const dept = latestAssignment
    ? db.departments.find((d) => d.id === latestAssignment.department_id)
    : null;
  const assignee = latestAssignment?.assigned_to
    ? db.profiles.find((p) => p.id === latestAssignment.assigned_to)
    : null;

  const duplicates: DuplicateLink[] = db.duplicate_links
    .filter(
      (d) =>
        d.complaint_id === complaint.id ||
        d.related_complaint_id === complaint.id
    )
    .map((d) => {
      const otherId =
        d.complaint_id === complaint.id ? d.related_complaint_id : d.complaint_id;
      const other = db.complaints.find((c) => c.id === otherId);
      return {
        ...d,
        related_complaint_id: otherId,
        related_complaint_number: other?.complaint_number,
        related_complaint_title: other?.title,
        related_complaint_status: other?.status,
      };
    });

  const history = db.status_history
    .filter((h) => h.complaint_id === complaint.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((h) => ({
      ...h,
      changed_by_name: h.changed_by
        ? db.profiles.find((p) => p.id === h.changed_by)?.full_name ?? "Authority"
        : "System",
    }));

  const reporter = complaint.user_id
    ? db.profiles.find((p) => p.id === complaint.user_id)
    : null;

  return {
    ...complaint,
    reporter_name: complaint.is_demo
      ? "CivicSignal Demo Citizen"
      : reporter?.full_name ?? "Registered Citizen",
    media,
    ai_analysis: aiAnalyses[0] ?? null,
    assignment: latestAssignment
      ? {
          ...latestAssignment,
          department_name: dept?.name,
          assigned_to_name: assignee?.full_name ?? null,
        }
      : null,
    duplicates,
    status_history: history,
  };
}

function applyComplaintFilters(
  items: ComplaintRecord[],
  filters?: ComplaintQueryFilters
): ComplaintRecord[] {
  let result = [...items];

  if (filters?.category && filters.category !== "all") {
    result = result.filter((c) => c.category === filters.category);
  }
  if (filters?.priority && filters.priority !== "all") {
    result = result.filter((c) => c.priority === filters.priority);
  }
  if (filters?.status && filters.status !== "all") {
    result = result.filter((c) => c.status === filters.status);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    result = result.filter(
      (c) =>
        c.complaint_number.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }

  if (filters?.sort === "severity") {
    result.sort((a, b) => b.severity_score - a.severity_score);
  } else if (filters?.sort === "oldest") {
    result.sort((a, b) => a.created_at.localeCompare(b.created_at));
  } else {
    result.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  return result;
}

export async function listDepartments(): Promise<Department[]> {
  if (!isSupabaseConfigured()) {
    return readDemoDb().departments;
  }

  const admin = createAdminSupabaseClient();
  const client = admin ?? (await createServerSupabaseClient());
  if (!client) return readDemoDb().departments;

  const { data } = await client
    .from("departments")
    .select("*")
    .order("name", { ascending: true });
  return (data as Department[]) ?? [];
}

export async function listComplaints(
  userProfile: UserProfile | null,
  filters?: ComplaintQueryFilters
): Promise<ComplaintRecord[]> {
  const isAuthority = isAuthorityRole(userProfile?.role);

  if (!isSupabaseConfigured()) {
    const db = readDemoDb();
    let visible = db.complaints;
    if (!isAuthority) {
      if (filters?.mineOnly) {
        visible = userProfile
          ? visible.filter((c) => c.user_id === userProfile.id)
          : [];
      } else {
        visible = visible.filter(
          (c) => c.is_demo || (userProfile && c.user_id === userProfile.id)
        );
      }
    }
    const hydrated = visible.map((c) => hydrateDemoComplaint(c, db));
    return applyComplaintFilters(hydrated, filters);
  }

  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  const client = isAuthority ? (admin ?? supabase) : supabase;
  if (!client) return [];

  let query = client.from("complaints").select("*");
  if (!isAuthority) {
    if (filters?.mineOnly) {
      if (!userProfile) return [];
      query = query.eq("user_id", userProfile.id);
    } else if (userProfile) {
      query = query.or(`is_demo.eq.true,user_id.eq.${userProfile.id}`);
    } else {
      query = query.eq("is_demo", true);
    }
  }

  const { data: complaints, error } = await query.order("created_at", {
    ascending: false,
  });
  if (error || !complaints) return [];

  const hydrated = await hydrateSupabaseComplaints(
    complaints as ComplaintRecord[],
    admin ?? client
  );
  return applyComplaintFilters(hydrated, filters);
}

async function hydrateSupabaseComplaints(
  complaints: ComplaintRecord[],
  client: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>
): Promise<ComplaintRecord[]> {
  if (complaints.length === 0) return [];
  const ids = complaints.map((c) => c.id);

  const [mediaRes, aiRes, assignRes, dupRes, histRes, deptRes] =
    await Promise.all([
      client.from("complaint_media").select("*").in("complaint_id", ids),
      client
        .from("ai_analyses")
        .select("*")
        .in("complaint_id", ids)
        .order("created_at", { ascending: false }),
      client
        .from("complaint_assignments")
        .select("*")
        .in("complaint_id", ids)
        .order("assigned_at", { ascending: false }),
      client
        .from("duplicate_links")
        .select("*")
        .or(
          `complaint_id.in.(${ids.join(",")}),related_complaint_id.in.(${ids.join(",")})`
        ),
      client
        .from("status_history")
        .select("*")
        .in("complaint_id", ids)
        .order("created_at", { ascending: true }),
      client.from("departments").select("id, name"),
    ]);

  const deptMap = new Map<string, string>(
    ((deptRes.data as Array<{ id: string; name: string }>) ?? []).map((d) => [
      d.id,
      d.name,
    ])
  );
  const complaintLookup = new Map(complaints.map((c) => [c.id, c]));

  const mediaByComplaint = new Map<string, ComplaintMedia[]>();
  for (const item of (mediaRes.data as ComplaintMedia[]) ?? []) {
    let signedUrl: string | null = null;
    const { data: signed } = await client.storage
      .from("complaint-media")
      .createSignedUrl(item.storage_path, 3600);
    signedUrl = signed?.signedUrl ?? null;

    const list = mediaByComplaint.get(item.complaint_id) ?? [];
    list.push({ ...item, signed_url: signedUrl });
    mediaByComplaint.set(item.complaint_id, list);
  }

  return complaints.map((c) => {
    const ai = ((aiRes.data as AiAnalysis[]) ?? []).find(
      (a) => a.complaint_id === c.id
    );
    const assign = ((assignRes.data as ComplaintAssignment[]) ?? []).find(
      (a) => a.complaint_id === c.id
    );
    const dups = ((dupRes.data as DuplicateLink[]) ?? [])
      .filter((d) => d.complaint_id === c.id || d.related_complaint_id === c.id)
      .map((d) => {
        const otherId =
          d.complaint_id === c.id ? d.related_complaint_id : d.complaint_id;
        const other = complaintLookup.get(otherId);
        return {
          ...d,
          related_complaint_id: otherId,
          related_complaint_number: other?.complaint_number,
          related_complaint_title: other?.title,
          related_complaint_status: other?.status,
        };
      });
    const history = ((histRes.data as StatusHistoryEntry[]) ?? []).filter(
      (h) => h.complaint_id === c.id
    );

    return {
      ...c,
      media: mediaByComplaint.get(c.id) ?? [],
      ai_analysis: ai ?? null,
      assignment: assign
        ? {
            ...assign,
            department_name: deptMap.get(assign.department_id),
          }
        : null,
      duplicates: dups,
      status_history: history,
    };
  });
}

export async function getComplaintById(
  idOrNumber: string,
  userProfile: UserProfile | null
): Promise<ComplaintRecord | null> {
  const isAuthority = isAuthorityRole(userProfile?.role);

  if (!isSupabaseConfigured()) {
    const db = readDemoDb();
    const found = db.complaints.find(
      (c) => c.id === idOrNumber || c.complaint_number === idOrNumber
    );
    if (!found) return null;
    if (!isAuthority && !found.is_demo && found.user_id !== userProfile?.id) {
      return null;
    }
    return hydrateDemoComplaint(found, db);
  }

  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  const client = isAuthority ? (admin ?? supabase) : supabase;
  if (!client) return null;

  const isUuid = /^[0-9a-f-]{36}$/i.test(idOrNumber);
  const { data: found } = await client
    .from("complaints")
    .select("*")
    .eq(isUuid ? "id" : "complaint_number", idOrNumber)
    .maybeSingle();

  if (!found) return null;
  const complaint = found as ComplaintRecord;
  if (!isAuthority && !complaint.is_demo && complaint.user_id !== userProfile?.id) {
    return null;
  }

  const [hydrated] = await hydrateSupabaseComplaints([complaint], admin ?? client);
  return hydrated ?? null;
}

export async function createComplaint(
  input: CreateComplaintInput,
  imageFile: { buffer: Buffer; mimeType: string; name: string; size: number } | null,
  userProfile: UserProfile
): Promise<{
  complaint: ComplaintRecord;
  aiWarning: string | null;
}> {
  const now = new Date().toISOString();

  // 1. Run Gemini AI analysis (never blocks complaint persistence if unavailable)
  const imageBase64 = imageFile ? imageFile.buffer.toString("base64") : null;
  const geminiResult = await analyzeComplaintWithGemini({
    title: input.title,
    description: input.description,
    userSelectedCategory: input.category,
    address: input.address,
    imageBase64,
    imageMimeType: imageFile?.mimeType ?? null,
  });

  const aiSucceeded = geminiResult.ok;
  const effectiveCategory: CivicCategory = aiSucceeded
    ? geminiResult.data.category
    : input.category;

  // 2. Fetch existing records to run duplicate detection before finalizing severity
  const existingForDuplicates = isSupabaseConfigured()
    ? await fetchAllComplaintsForDuplicateScan()
    : readDemoDb().complaints;

  const duplicateCandidates = detectPotentialDuplicates(
    {
      title: input.title,
      description: input.description,
      category: effectiveCategory,
      address: input.address,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      created_at: now,
    },
    existingForDuplicates
  );

  // 3. Compute transparent explainable severity & priority
  const severity = computeExplainableSeverity({
    category: effectiveCategory,
    title: input.title,
    description: input.description,
    address: input.address,
    aiBaseScore: aiSucceeded ? geminiResult.data.severity_score : null,
    relatedReportCount: duplicateCandidates.length,
    createdAt: now,
  });

  if (!isSupabaseConfigured()) {
    const db = readDemoDb();
    db.seq += 1;
    const complaintId = crypto.randomUUID();
    const complaintNumber = `CS-2026-${String(db.seq).padStart(4, "0")}`;

    const newComplaint: ComplaintRecord = {
      id: complaintId,
      complaint_number: complaintNumber,
      user_id: userProfile.id,
      title: input.title,
      description: input.description,
      category: effectiveCategory,
      status: "submitted",
      priority: severity.priority,
      severity_score: severity.score,
      ai_status: aiSucceeded ? "completed" : "pending",
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      address: input.address,
      is_demo: false,
      created_at: now,
      updated_at: now,
    };
    db.complaints.unshift(newComplaint);

    if (imageFile) {
      const savedPath = saveDemoUpload(complaintId, imageFile.name, imageFile.buffer);
      db.media.push({
        id: crypto.randomUUID(),
        complaint_id: complaintId,
        storage_path: savedPath,
        media_type: imageFile.mimeType,
        file_size_bytes: imageFile.size,
        created_at: now,
      });
    }

    const analysisRecord: AiAnalysis = aiSucceeded
      ? {
          id: crypto.randomUUID(),
          complaint_id: complaintId,
          detected_category: geminiResult.data.category,
          detected_issue: geminiResult.data.issue,
          severity_score: severity.score,
          priority: severity.priority,
          recommended_department: geminiResult.data.department,
          confidence: geminiResult.data.confidence,
          uncertainty_note: geminiResult.data.uncertainty_note,
          explanation: geminiResult.data.explanation,
          recommended_action: geminiResult.data.recommended_action,
          severity_breakdown: severity.breakdown,
          model_name: geminiResult.modelName,
          is_manual_override: false,
          raw_response: geminiResult.rawResponse,
          created_at: now,
        }
      : {
          id: crypto.randomUUID(),
          complaint_id: complaintId,
          detected_category: effectiveCategory,
          detected_issue: "Pending Gemini visual/NLP assessment",
          severity_score: severity.score,
          priority: severity.priority,
          recommended_department: getDefaultDepartmentForCategory(effectiveCategory),
          confidence: 0.35,
          uncertainty_note: geminiResult.reason,
          explanation:
            "Preliminary score generated by CivicSignal rule engine while Gemini AI analysis is pending.",
          recommended_action: severity.recommendedAction,
          severity_breakdown: severity.breakdown,
          model_name: "rule-engine-fallback",
          is_manual_override: false,
          raw_response: null,
          created_at: now,
        };
    db.ai_analyses.push(analysisRecord);

    for (const dup of duplicateCandidates) {
      db.duplicate_links.push({
        id: crypto.randomUUID(),
        complaint_id: complaintId,
        related_complaint_id: dup.related_complaint_id,
        similarity_score: dup.similarity_score,
        distance_meters: dup.distance_meters,
        reason: dup.reason,
        review_status: "pending",
        created_at: now,
      });
    }

    db.status_history.push({
      id: crypto.randomUUID(),
      complaint_id: complaintId,
      previous_status: null,
      new_status: "submitted",
      changed_by: userProfile.id,
      notes: aiSucceeded
        ? `Submitted and triaged with Gemini AI (${severity.priority} ${severity.score}/100).`
        : "Submitted successfully; Gemini AI analysis queued as pending.",
      created_at: now,
    });

    db.notifications.unshift({
      id: crypto.randomUUID(),
      user_id: userProfile.id,
      complaint_id: complaintId,
      message: `Complaint ${complaintNumber} received (${severity.priority} preliminary priority).`,
      read_at: null,
      created_at: now,
    });

    writeDemoDb(db);
    return {
      complaint: hydrateDemoComplaint(newComplaint, db),
      aiWarning: aiSucceeded ? null : geminiResult.reason,
    };
  }

  // Supabase persistence path
  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();
  const dbWriter = admin ?? supabase;
  if (!supabase || !dbWriter) {
    throw new Error("Supabase client unavailable");
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("complaints")
    .insert({
      complaint_number: "", // populated by trg_generate_complaint_number
      user_id: userProfile.id,
      title: input.title,
      description: input.description,
      category: effectiveCategory,
      status: "submitted",
      priority: severity.priority,
      severity_score: severity.score,
      ai_status: aiSucceeded ? "completed" : "pending",
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      address: input.address,
      is_demo: false,
    })
    .select("*")
    .single();

  if (insertErr || !inserted) {
    throw new Error(insertErr?.message ?? "Failed to persist complaint");
  }

  const complaint = inserted as ComplaintRecord;

  if (imageFile) {
    const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${userProfile.id}/${complaint.id}/${Date.now()}-${safeName}`;
    const { error: uploadErr } = await supabase.storage
      .from("complaint-media")
      .upload(storagePath, imageFile.buffer, {
        contentType: imageFile.mimeType,
        upsert: false,
      });

    if (!uploadErr) {
      await supabase.from("complaint_media").insert({
        complaint_id: complaint.id,
        storage_path: storagePath,
        media_type: imageFile.mimeType,
        file_size_bytes: imageFile.size,
      });
    }
  }

  await dbWriter.from("ai_analyses").insert({
    complaint_id: complaint.id,
    detected_category: aiSucceeded ? geminiResult.data.category : effectiveCategory,
    detected_issue: aiSucceeded
      ? geminiResult.data.issue
      : "Pending Gemini visual/NLP assessment",
    severity_score: severity.score,
    priority: severity.priority,
    recommended_department: aiSucceeded
      ? geminiResult.data.department
      : getDefaultDepartmentForCategory(effectiveCategory),
    confidence: aiSucceeded ? geminiResult.data.confidence : 0.35,
    uncertainty_note: aiSucceeded
      ? geminiResult.data.uncertainty_note
      : geminiResult.reason,
    explanation: aiSucceeded
      ? geminiResult.data.explanation
      : "Preliminary score generated by CivicSignal rule engine while Gemini AI analysis is pending.",
    recommended_action: aiSucceeded
      ? geminiResult.data.recommended_action
      : severity.recommendedAction,
    severity_breakdown: severity.breakdown,
    model_name: aiSucceeded ? geminiResult.modelName : "rule-engine-fallback",
    is_manual_override: false,
    raw_response: aiSucceeded ? geminiResult.rawResponse : null,
  });

  if (duplicateCandidates.length > 0) {
    await dbWriter.from("duplicate_links").insert(
      duplicateCandidates.map((dup) => ({
        complaint_id: complaint.id,
        related_complaint_id: dup.related_complaint_id,
        similarity_score: dup.similarity_score,
        distance_meters: dup.distance_meters,
        reason: dup.reason,
        review_status: "pending",
      }))
    );
  }

  await supabase.from("status_history").insert({
    complaint_id: complaint.id,
    previous_status: null,
    new_status: "submitted",
    changed_by: userProfile.id,
    notes: aiSucceeded
      ? `Submitted and triaged with Gemini AI (${severity.priority} ${severity.score}/100).`
      : "Submitted successfully; Gemini AI analysis queued as pending.",
  });

  await dbWriter.from("notifications").insert({
    user_id: userProfile.id,
    complaint_id: complaint.id,
    message: `Complaint ${complaint.complaint_number} received (${severity.priority} preliminary priority).`,
  });

  const [hydrated] = await hydrateSupabaseComplaints([complaint], dbWriter);
  return {
    complaint: hydrated ?? complaint,
    aiWarning: aiSucceeded ? null : geminiResult.reason,
  };
}

async function fetchAllComplaintsForDuplicateScan(): Promise<ComplaintRecord[]> {
  const admin = createAdminSupabaseClient();
  const client = admin ?? (await createServerSupabaseClient());
  if (!client) return [];
  const { data } = await client
    .from("complaints")
    .select("*")
    .neq("status", "rejected")
    .order("created_at", { ascending: false })
    .limit(250);
  return (data as ComplaintRecord[]) ?? [];
}

export async function updateComplaintAsAuthority(
  complaintId: string,
  payload: UpdateComplaintInput,
  authority: UserProfile
): Promise<ComplaintRecord> {
  if (!isAuthorityRole(authority.role)) {
    throw new Error("Forbidden: Authority role required.");
  }

  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const db = readDemoDb();
    const index = db.complaints.findIndex(
      (c) => c.id === complaintId || c.complaint_number === complaintId
    );
    if (index === -1) throw new Error("Complaint not found.");

    const existing = db.complaints[index];
    const previousStatus = existing.status;
    const nextStatus = payload.status ?? existing.status;

    db.complaints[index] = {
      ...existing,
      status: nextStatus,
      priority: payload.priority ?? existing.priority,
      severity_score: payload.severity_score ?? existing.severity_score,
      category: payload.category ?? existing.category,
      updated_at: now,
    };

    if (payload.department_id) {
      db.assignments.push({
        id: crypto.randomUUID(),
        complaint_id: existing.id,
        department_id: payload.department_id,
        assigned_to: payload.assigned_to ?? null,
        assigned_by: authority.id,
        notes: payload.notes ?? null,
        assigned_at: now,
      });
    }

    if (payload.override_explanation || payload.severity_score !== undefined || payload.priority !== undefined) {
      const latestAi = db.ai_analyses
        .filter((a) => a.complaint_id === existing.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

      db.ai_analyses.push({
        id: crypto.randomUUID(),
        complaint_id: existing.id,
        detected_category: payload.category ?? existing.category,
        detected_issue: latestAi?.detected_issue ?? existing.title,
        severity_score: payload.severity_score ?? existing.severity_score,
        priority: payload.priority ?? existing.priority,
        recommended_department:
          db.departments.find((d) => d.id === payload.department_id)?.name ??
          latestAi?.recommended_department ??
          getDefaultDepartmentForCategory(existing.category),
        confidence: 1,
        uncertainty_note: "Manually reviewed and verified by civic authority.",
        explanation:
          payload.override_explanation ||
          latestAi?.explanation ||
          "Severity/category adjusted during authority triage.",
        recommended_action:
          latestAi?.recommended_action ?? "Proceed with assigned municipal workflow.",
        model_name: "authority-manual-override",
        is_manual_override: true,
        created_at: now,
      });
    }

    if (nextStatus !== previousStatus || payload.notes || payload.department_id) {
      const deptName = payload.department_id
        ? db.departments.find((d) => d.id === payload.department_id)?.name
        : undefined;
      db.status_history.push({
        id: crypto.randomUUID(),
        complaint_id: existing.id,
        previous_status: previousStatus,
        new_status: nextStatus,
        changed_by: authority.id,
        notes:
          payload.notes ||
          (deptName
            ? `Assigned to ${deptName} by ${authority.full_name}.`
            : `Status updated from ${previousStatus} to ${nextStatus}.`),
        created_at: now,
      });

      if (existing.user_id) {
        db.notifications.unshift({
          id: crypto.randomUUID(),
          user_id: existing.user_id,
          complaint_id: existing.id,
          message: `${existing.complaint_number} updated to "${nextStatus.replace("_", " ")}"${deptName ? ` (${deptName})` : ""}.`,
          read_at: null,
          created_at: now,
        });
      }
    }

    writeDemoDb(db);
    return hydrateDemoComplaint(db.complaints[index], db);
  }

  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  const client = admin ?? supabase;
  if (!client) throw new Error("Supabase client unavailable.");

  const { data: existingData } = await client
    .from("complaints")
    .select("*")
    .eq("id", complaintId)
    .single();
  if (!existingData) throw new Error("Complaint not found.");
  const existing = existingData as ComplaintRecord;

  const updates: Partial<ComplaintRecord> = {};
  if (payload.status) updates.status = payload.status;
  if (payload.priority) updates.priority = payload.priority;
  if (payload.severity_score !== undefined)
    updates.severity_score = payload.severity_score;
  if (payload.category) updates.category = payload.category;

  if (Object.keys(updates).length > 0) {
    const { error: updErr } = await client
      .from("complaints")
      .update(updates)
      .eq("id", existing.id);
    if (updErr) throw new Error(updErr.message);
  }

  if (payload.department_id) {
    await client.from("complaint_assignments").insert({
      complaint_id: existing.id,
      department_id: payload.department_id,
      assigned_to: payload.assigned_to ?? null,
      assigned_by: authority.id,
      notes: payload.notes ?? null,
    });
  }

  if (
    payload.override_explanation ||
    payload.severity_score !== undefined ||
    payload.priority !== undefined
  ) {
    await client.from("ai_analyses").insert({
      complaint_id: existing.id,
      detected_category: payload.category ?? existing.category,
      detected_issue: existing.title,
      severity_score: payload.severity_score ?? existing.severity_score,
      priority: payload.priority ?? existing.priority,
      recommended_department: getDefaultDepartmentForCategory(
        payload.category ?? existing.category
      ),
      confidence: 1,
      uncertainty_note: "Manually reviewed and verified by civic authority.",
      explanation:
        payload.override_explanation ||
        "Severity/category adjusted during authority triage.",
      recommended_action: "Proceed with assigned municipal workflow.",
      model_name: "authority-manual-override",
      is_manual_override: true,
    });
  }

  const nextStatus = payload.status ?? existing.status;
  if (nextStatus !== existing.status || payload.notes || payload.department_id) {
    await client.from("status_history").insert({
      complaint_id: existing.id,
      previous_status: existing.status,
      new_status: nextStatus,
      changed_by: authority.id,
      notes:
        payload.notes || `Status updated from ${existing.status} to ${nextStatus}.`,
    });

    if (existing.user_id) {
      await client.from("notifications").insert({
        user_id: existing.user_id,
        complaint_id: existing.id,
        message: `${existing.complaint_number} updated to "${nextStatus.replace("_", " ")}".`,
      });
    }
  }

  const { data: updatedRow } = await client
    .from("complaints")
    .select("*")
    .eq("id", existing.id)
    .single();
  const [hydrated] = await hydrateSupabaseComplaints(
    [updatedRow as ComplaintRecord],
    client
  );
  return hydrated;
}

export async function reviewDuplicateLink(
  linkId: string,
  reviewStatus: DuplicateReviewStatus,
  authority: UserProfile
): Promise<void> {
  if (!isAuthorityRole(authority.role)) {
    throw new Error("Forbidden: Authority role required.");
  }

  if (!isSupabaseConfigured()) {
    const db = readDemoDb();
    const link = db.duplicate_links.find((d) => d.id === linkId);
    if (!link) throw new Error("Duplicate link not found.");
    link.review_status = reviewStatus;
    link.reviewed_by = authority.id;
    link.reviewed_at = new Date().toISOString();
    writeDemoDb(db);
    return;
  }

  const admin = createAdminSupabaseClient();
  const client = admin ?? (await createServerSupabaseClient());
  if (!client) throw new Error("Supabase unavailable.");
  const { error } = await client
    .from("duplicate_links")
    .update({
      review_status: reviewStatus,
      reviewed_by: authority.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", linkId);
  if (error) throw new Error(error.message);
}

export async function retryAiAnalysis(
  complaintId: string,
  authority: UserProfile
): Promise<{ ok: boolean; message: string }> {
  if (!isAuthorityRole(authority.role)) {
    throw new Error("Forbidden: Authority role required.");
  }

  const complaint = await getComplaintById(complaintId, authority);
  if (!complaint) throw new Error("Complaint not found.");

  const result = await analyzeComplaintWithGemini({
    title: complaint.title,
    description: complaint.description,
    userSelectedCategory: complaint.category,
    address: complaint.address,
  });

  if (!result.ok) {
    return { ok: false, message: result.reason };
  }

  const severity = computeExplainableSeverity({
    category: result.data.category,
    title: complaint.title,
    description: complaint.description,
    address: complaint.address,
    aiBaseScore: result.data.severity_score,
    relatedReportCount: complaint.duplicates?.length ?? 0,
    createdAt: complaint.created_at,
  });

  if (!isSupabaseConfigured()) {
    const db = readDemoDb();
    const target = db.complaints.find((c) => c.id === complaint.id);
    if (target) {
      target.ai_status = "completed";
      target.category = result.data.category;
      target.severity_score = severity.score;
      target.priority = severity.priority;
      target.updated_at = new Date().toISOString();
    }
    db.ai_analyses.push({
      id: crypto.randomUUID(),
      complaint_id: complaint.id,
      detected_category: result.data.category,
      detected_issue: result.data.issue,
      severity_score: severity.score,
      priority: severity.priority,
      recommended_department: result.data.department,
      confidence: result.data.confidence,
      uncertainty_note: result.data.uncertainty_note,
      explanation: result.data.explanation,
      recommended_action: result.data.recommended_action,
      severity_breakdown: severity.breakdown,
      model_name: result.modelName,
      is_manual_override: false,
      raw_response: result.rawResponse,
      created_at: new Date().toISOString(),
    });
    writeDemoDb(db);
    return { ok: true, message: "Gemini AI analysis completed." };
  }

  const admin = createAdminSupabaseClient();
  const client = admin ?? (await createServerSupabaseClient());
  if (!client) throw new Error("Supabase unavailable.");

  await client
    .from("complaints")
    .update({
      ai_status: "completed",
      category: result.data.category,
      severity_score: severity.score,
      priority: severity.priority,
    })
    .eq("id", complaint.id);

  await client.from("ai_analyses").insert({
    complaint_id: complaint.id,
    detected_category: result.data.category,
    detected_issue: result.data.issue,
    severity_score: severity.score,
    priority: severity.priority,
    recommended_department: result.data.department,
    confidence: result.data.confidence,
    uncertainty_note: result.data.uncertainty_note,
    explanation: result.data.explanation,
    recommended_action: result.data.recommended_action,
    severity_breakdown: severity.breakdown,
    model_name: result.modelName,
    is_manual_override: false,
    raw_response: result.rawResponse,
  });

  return { ok: true, message: "Gemini AI analysis completed." };
}

export async function listNotifications(
  userProfile: UserProfile | null
): Promise<CivicNotification[]> {
  if (!userProfile) return [];
  if (!isSupabaseConfigured()) {
    const db = readDemoDb();
    return db.notifications
      .filter((n) => n.user_id === userProfile.id)
      .slice(0, 20);
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userProfile.id)
    .order("created_at", { ascending: false })
    .limit(20);
  return (data as CivicNotification[]) ?? [];
}

export async function markNotificationRead(
  notificationId: string,
  userProfile: UserProfile
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const db = readDemoDb();
    const n = db.notifications.find(
      (item) => item.id === notificationId && item.user_id === userProfile.id
    );
    if (n) {
      n.read_at = new Date().toISOString();
      writeDemoDb(db);
    }
    return;
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) return;
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", userProfile.id);
}

export async function getDashboardSummary(
  userProfile: UserProfile | null
): Promise<DashboardSummary> {
  const complaints = await listComplaints(userProfile);
  const departments = await listDepartments();

  const total = complaints.length;
  const resolved = complaints.filter((c) => c.status === "resolved");
  const open = complaints.filter(
    (c) => c.status !== "resolved" && c.status !== "rejected"
  );
  const critical = open.filter((c) => c.priority === "Critical");
  const pendingAi = complaints.filter((c) => c.ai_status !== "completed").length;

  let pendingDuplicates = 0;
  const seenDupIds = new Set<string>();
  for (const c of complaints) {
    for (const d of c.duplicates ?? []) {
      if (d.review_status === "pending" && !seenDupIds.has(d.id)) {
        seenDupIds.add(d.id);
        pendingDuplicates += 1;
      }
    }
  }

  let avgResolutionHours: number | null = null;
  if (resolved.length > 0) {
    const totalHours = resolved.reduce((acc, c) => {
      const diff =
        new Date(c.updated_at).getTime() - new Date(c.created_at).getTime();
      return acc + Math.max(0.5, diff / 3_600_000);
    }, 0);
    avgResolutionHours = Math.round((totalHours / resolved.length) * 10) / 10;
  }

  // Category breakdown
  const catCounts = new Map<string, number>();
  for (const c of complaints) {
    catCounts.set(c.category, (catCounts.get(c.category) ?? 0) + 1);
  }
  const category_breakdown = Array.from(catCounts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  // Priority breakdown
  const priorities: PriorityLevel[] = ["Critical", "High", "Medium", "Low"];
  const priority_breakdown = priorities.map((priority) => ({
    priority,
    count: complaints.filter((c) => c.priority === priority).length,
  }));

  // Status breakdown
  const statuses: ComplaintStatus[] = [
    "submitted",
    "under_review",
    "assigned",
    "in_progress",
    "resolved",
    "rejected",
  ];
  const status_breakdown = statuses.map((status) => ({
    status,
    count: complaints.filter((c) => c.status === status).length,
  }));

  // Daily trend for the last 7 days
  const daily_trend: Array<{ date: string; submitted: number; resolved: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(Date.now() - i * 86_400_000);
    const key = day.toISOString().slice(0, 10);
    const label = day.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    const submittedCount = complaints.filter(
      (c) => c.created_at.slice(0, 10) === key
    ).length;
    const resolvedCount = complaints.filter(
      (c) => c.status === "resolved" && c.updated_at.slice(0, 10) === key
    ).length;
    daily_trend.push({
      date: label,
      submitted: submittedCount,
      resolved: resolvedCount,
    });
  }

  // Department performance
  const department_performance = departments.map((dept) => {
    const assigned = complaints.filter(
      (c) => c.assignment?.department_id === dept.id
    );
    const resolvedByDept = assigned.filter((c) => c.status === "resolved").length;
    const avgSeverity =
      assigned.length > 0
        ? Math.round(
            assigned.reduce((s, c) => s + c.severity_score, 0) / assigned.length
          )
        : 0;
    return {
      department: dept.name,
      assigned: assigned.length,
      resolved: resolvedByDept,
      avg_severity: avgSeverity,
    };
  });

  // Geographic hotspots (group coordinates rounded to ~300m grid)
  const hotspotMap = new Map<
    string,
    {
      area: string;
      count: number;
      totalSeverity: number;
      latSum: number;
      lngSum: number;
    }
  >();
  for (const c of complaints) {
    if (typeof c.latitude !== "number" || typeof c.longitude !== "number") {
      continue;
    }
    const gridKey = `${c.latitude.toFixed(3)},${c.longitude.toFixed(3)}`;
    const existing = hotspotMap.get(gridKey);
    if (existing) {
      existing.count += 1;
      existing.totalSeverity += c.severity_score;
      existing.latSum += c.latitude;
      existing.lngSum += c.longitude;
    } else {
      hotspotMap.set(gridKey, {
        area: c.address.split(",")[0] || c.address,
        count: 1,
        totalSeverity: c.severity_score,
        latSum: c.latitude,
        lngSum: c.longitude,
      });
    }
  }
  const hotspots = Array.from(hotspotMap.values())
    .map((h) => ({
      area: h.area,
      count: h.count,
      avg_severity: Math.round(h.totalSeverity / h.count),
      latitude: Math.round((h.latSum / h.count) * 10000) / 10000,
      longitude: Math.round((h.lngSum / h.count) * 10000) / 10000,
    }))
    .sort((a, b) => b.count - a.count || b.avg_severity - a.avg_severity)
    .slice(0, 6);

  const topCategory = category_breakdown[0];
  const topHotspot = hotspots[0];
  const emerging_clusters: string[] = [];

  if (topCategory) {
    emerging_clusters.push(
      `Highest volume category: ${topCategory.category} (${topCategory.count} report${topCategory.count === 1 ? "" : "s"}).`
    );
  }
  if (topHotspot && topHotspot.count > 1) {
    emerging_clusters.push(
      `Spatial cluster detected near ${topHotspot.area} (${topHotspot.count} reports, avg severity ${topHotspot.avg_severity}/100).`
    );
  }
  if (pendingDuplicates > 0) {
    emerging_clusters.push(
      `${pendingDuplicates} potential duplicate link${pendingDuplicates === 1 ? "" : "s"} awaiting authority confirmation.`
    );
  }
  if (critical.length > 0) {
    emerging_clusters.push(
      `${critical.length} open Critical-priority incident${critical.length === 1 ? "" : "s"} require immediate field verification.`
    );
  }

  const recommendations: string[] = [];
  if (critical.length > 0) {
    recommendations.push(
      `Prioritize field verification for ${critical.map((c) => c.complaint_number).slice(0, 3).join(", ")}.`
    );
  }
  if (pendingDuplicates > 0) {
    recommendations.push(
      "Consolidate pending duplicate reports to avoid dispatching overlapping crews."
    );
  }
  if (pendingAi > 0) {
    recommendations.push(
      `Run or retry AI triage on ${pendingAi} pending complaint${pendingAi === 1 ? "" : "s"} once Gemini API is active.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "All active queues are triaged. Continue monitoring incoming citizen signals."
    );
  }

  return {
    total_complaints: total,
    open_complaints: open.length,
    critical_complaints: critical.length,
    resolved_complaints: resolved.length,
    avg_resolution_hours: avgResolutionHours,
    pending_duplicates: pendingDuplicates,
    pending_ai_analyses: pendingAi,
    category_breakdown,
    priority_breakdown,
    status_breakdown,
    daily_trend,
    department_performance,
    hotspots,
    city_intelligence_summary: {
      headline:
        critical.length > 0
          ? `${critical.length} Critical civic incident${critical.length === 1 ? "" : "s"} active across ${open.length} open reports`
          : `${open.length} open civic reports monitored with ${resolved.length} resolved`,
      emerging_clusters,
      recommendations,
      disclaimer: SEVERITY_DISCLAIMER,
    },
    data_source: isSupabaseConfigured() ? "supabase" : "local_demo",
  };
}
