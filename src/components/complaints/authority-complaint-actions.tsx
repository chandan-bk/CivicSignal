"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BrainCircuit,
  Check,
  GitMerge,
  RefreshCw,
  Save,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, SelectNative, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatStatusLabel } from "@/lib/utils/cn";
import {
  CIVIC_CATEGORIES,
  COMPLAINT_STATUSES,
  PRIORITY_LEVELS,
  type CivicCategory,
  type ComplaintRecord,
  type ComplaintStatus,
  type Department,
  type DuplicateReviewStatus,
  type PriorityLevel,
} from "@/types/civic";

export function AuthorityComplaintActions({
  complaint,
  departments,
}: {
  complaint: ComplaintRecord;
  departments: Department[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState<ComplaintStatus>(complaint.status);
  const [priority, setPriority] = useState<PriorityLevel>(complaint.priority);
  const [severityScore, setSeverityScore] = useState<number>(
    complaint.severity_score
  );
  const [category, setCategory] = useState<CivicCategory>(complaint.category);
  const [departmentId, setDepartmentId] = useState<string>(
    complaint.assignment?.department_id ?? ""
  );
  const [notes, setNotes] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [retryingAi, setRetryingAi] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function handleSaveUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          priority,
          severity_score: Number(severityScore),
          category,
          department_id: departmentId || null,
          notes: notes.trim() || undefined,
          override_explanation: overrideReason.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error ?? "Failed to save update.",
        });
        return;
      }
      setNotes("");
      setOverrideReason("");
      setFeedback({
        type: "ok",
        text: "Complaint assignment, status, and audit history updated.",
      });
      router.refresh();
    } catch {
      setFeedback({ type: "err", text: "Network error saving changes." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicateDecision(
    linkId: string,
    decision: DuplicateReviewStatus
  ) {
    setFeedback(null);
    const res = await fetch(`/api/duplicates/${linkId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review_status: decision }),
    });
    if (!res.ok) {
      setFeedback({ type: "err", text: "Unable to update duplicate status." });
      return;
    }
    setFeedback({
      type: "ok",
      text: `Duplicate candidate marked as ${decision.replace("_", " ")}.`,
    });
    router.refresh();
  }

  async function handleRetryAi() {
    setRetryingAi(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}/retry-ai`, {
        method: "POST",
      });
      const data = await res.json();
      setFeedback({
        type: res.ok ? "ok" : "err",
        text: data.message ?? "AI retry finished.",
      });
      router.refresh();
    } finally {
      setRetryingAi(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Authority Triage & Dispatch</CardTitle>
          <CardDescription>
            Assign department, update operational status, or override preliminary AI estimates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveUpdate} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="status">Workflow Status</Label>
                <SelectNative
                  id="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
                >
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {formatStatusLabel(s)}
                    </option>
                  ))}
                </SelectNative>
              </div>

              <div className="space-y-1">
                <Label htmlFor="department">Assigned Department</Label>
                <SelectNative
                  id="department"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                >
                  <option value="">-- Unassigned --</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (SLA {d.sla_hours}h)
                    </option>
                  ))}
                </SelectNative>
              </div>

              <div className="space-y-1">
                <Label htmlFor="priority">Priority Level</Label>
                <SelectNative
                  id="priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                >
                  {PRIORITY_LEVELS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </SelectNative>
              </div>

              <div className="space-y-1">
                <Label htmlFor="severity">Severity Score (0-100)</Label>
                <Input
                  id="severity"
                  type="number"
                  min={0}
                  max={100}
                  value={severityScore}
                  onChange={(e) => setSeverityScore(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="category">Confirmed Category</Label>
              <SelectNative
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CivicCategory)}
              >
                {CIVIC_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectNative>
            </div>

            <div className="space-y-1">
              <Label htmlFor="notes">Operational Audit Note</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Field crew dispatch note, inspection findings, or citizen update..."
                rows={2}
              />
            </div>

            {(severityScore !== complaint.severity_score ||
              priority !== complaint.priority) && (
              <div className="space-y-1">
                <Label htmlFor="overrideReason">
                  Manual Severity Override Rationale
                </Label>
                <Input
                  id="overrideReason"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Explain why score/priority was adjusted from AI estimate..."
                />
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-md border p-2.5 text-xs ${
                  feedback.type === "ok"
                    ? "border-[#b9f33d]/35 bg-[#b9f33d]/10 text-[#b9f33d]"
                    : "border-red-500/35 bg-red-500/10 text-red-300"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRetryAi}
                disabled={retryingAi}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${retryingAi ? "animate-spin" : ""}`}
                />
                {retryingAi ? "Running Gemini..." : "Re-run Gemini AI"}
              </Button>
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save & Notify Citizen"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Duplicate Candidate Review */}
      {complaint.duplicates && complaint.duplicates.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-300">
              <GitMerge className="h-4 w-4" />
              Potential Duplicate Review ({complaint.duplicates.length})
            </CardTitle>
            <CardDescription>
              Confirm whether linked reports represent the same physical incident.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {complaint.duplicates.map((dup) => (
              <div
                key={dup.id}
                className="rounded-lg border border-[#24362e] bg-[#0d1412] p-3 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#b9f33d]">
                      {dup.related_complaint_number}
                    </span>
                    <Badge variant="muted">
                      {Math.round(dup.similarity_score * 100)}% similarity
                    </Badge>
                    {dup.distance_meters !== null && (
                      <Badge variant="muted">{dup.distance_meters}m away</Badge>
                    )}
                  </div>
                  <Badge
                    variant={
                      dup.review_status === "confirmed_duplicate"
                        ? "high"
                        : dup.review_status === "dismissed"
                          ? "muted"
                          : "default"
                    }
                  >
                    {dup.review_status.replace("_", " ")}
                  </Badge>
                </div>

                {dup.related_complaint_title && (
                  <p className="font-medium text-[#f1f5f3]">
                    {dup.related_complaint_title}
                  </p>
                )}
                <p className="text-[#98aba2]">{dup.reason}</p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      handleDuplicateDecision(dup.id, "confirmed_duplicate")
                    }
                  >
                    <Check className="h-3.5 w-3.5 text-[#b9f33d]" />
                    Confirm Duplicate
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleDuplicateDecision(dup.id, "dismissed")}
                  >
                    <X className="h-3.5 w-3.5" />
                    Dismiss Link
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {complaint.ai_analysis?.severity_breakdown && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#b9f33d]">
              <BrainCircuit className="h-4 w-4" />
              Explainable Severity Factors
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <ul className="space-y-1 text-[#c7d4cd]">
              {complaint.ai_analysis.severity_breakdown.reasoning.map(
                (r, idx) => (
                  <li key={idx}>• {r}</li>
                )
              )}
            </ul>
            <p className="text-[11px] text-[#7c9288] pt-1 border-t border-[#203029]">
              {complaint.ai_analysis.severity_breakdown.disclaimer}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
