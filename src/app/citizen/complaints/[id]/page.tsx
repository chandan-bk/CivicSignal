import React, { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BrainCircuit,
  Clock,
  GitMerge,
  MapPin,
  ShieldAlert,
} from "lucide-react";
import { ServerShell } from "@/components/layout/server-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AiStatusBadge,
  DemoDataBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/complaints/status-badges";
import { getCurrentUserProfile } from "@/lib/services/auth-service";
import { getComplaintById } from "@/lib/services/civic-service";
import { formatRelativeTime, formatStatusLabel } from "@/lib/utils/cn";

async function CitizenComplaintDetailContent({ id }: { id: string }) {
  const user = await getCurrentUserProfile();
  const complaint = await getComplaintById(id, user);

  if (!complaint) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle>Complaint Not Found or Private</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-[#98aba2]">
          <p>
            This report does not exist or belongs to another citizen account.
          </p>
          <Button asChild size="sm">
            <Link href="/citizen">Back to Citizen Portal</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const ai = complaint.ai_analysis;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link href="/citizen">
            <ArrowLeft className="h-4 w-4" />
            Back to Citizen Portal
          </Link>
        </Button>
        <span className="font-mono text-xs text-[#98aba2]">
          Reported {formatRelativeTime(complaint.created_at)}
        </span>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-[#b9f33d]">
              {complaint.complaint_number}
            </span>
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            <AiStatusBadge aiStatus={complaint.ai_status} />
            {complaint.is_demo && <DemoDataBadge />}
          </div>
          <CardTitle className="text-lg pt-2">{complaint.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-[#c7d4cd] leading-relaxed">
            {complaint.description}
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs rounded-lg border border-[#22322b] bg-[#0d1412] p-3.5">
            <div>
              <span className="text-[#7c9288] block">Category</span>
              <span className="text-[#f1f5f3] font-medium">
                {complaint.category}
              </span>
            </div>
            <div>
              <span className="text-[#7c9288] block">Location</span>
              <span className="text-[#f1f5f3] font-medium flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#b9f33d]" />
                {complaint.address}
              </span>
            </div>
            <div>
              <span className="text-[#7c9288] block">Assigned Department</span>
              <span className="text-[#f1f5f3] font-medium">
                {complaint.assignment?.department_name ?? "Awaiting Assignment"}
              </span>
            </div>
          </div>

          {complaint.media && complaint.media.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#f1f5f3]">
                Submitted Evidence
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {complaint.media.map(
                  (m) =>
                    m.signed_url && (
                      <div
                        key={m.id}
                        className="overflow-hidden rounded-lg border border-[#24362e] bg-[#090d0c]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={m.signed_url}
                          alt="Complaint evidence"
                          className="max-h-64 w-full object-cover"
                        />
                      </div>
                    )
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {ai && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-[#b9f33d]">
                <BrainCircuit className="h-4 w-4" />
                Preliminary AI Triage Assessment
              </CardTitle>
              <Badge variant="muted">
                Severity {complaint.severity_score}/100 • Confidence{" "}
                {Math.round(ai.confidence * 100)}%
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <p className="text-[#f1f5f3]">{ai.explanation}</p>
            <p className="text-[#98aba2]">
              <strong className="text-[#c7d4cd]">Recommended Action:</strong>{" "}
              {ai.recommended_action}
            </p>
            {ai.uncertainty_note && (
              <div className="rounded border border-[#24362e] bg-[#0d1412] p-2.5 text-[11px] text-[#98aba2]">
                <ShieldAlert className="inline h-3.5 w-3.5 mr-1 text-amber-400" />
                {ai.uncertainty_note}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {complaint.duplicates && complaint.duplicates.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-300">
              <GitMerge className="h-4 w-4" />
              Related Civic Reports
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {complaint.duplicates.map((d) => (
              <div
                key={d.id}
                className="rounded-md border border-[#22322b] bg-[#0d1412] p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-[#b9f33d]">
                    {d.related_complaint_number}
                  </span>
                  <Badge variant="muted">
                    {d.review_status.replace("_", " ")}
                  </Badge>
                </div>
                <p className="mt-1 text-[#98aba2]">{d.reason}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#b9f33d]" />
            Status Audit Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(complaint.status_history ?? []).map((entry) => (
              <div
                key={entry.id}
                className="flex items-start justify-between gap-4 border-l-2 border-[#b9f33d]/40 pl-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#f1f5f3]">
                    {formatStatusLabel(entry.new_status)}
                  </span>
                  {entry.notes && (
                    <p className="text-[#98aba2] mt-0.5">{entry.notes}</p>
                  )}
                </div>
                <span className="shrink-0 text-[11px] text-[#7c9288]">
                  {formatRelativeTime(entry.created_at)}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function CitizenComplaintDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CitizenComplaintDetailContent id={id} />;
}

export default function CitizenComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading complaint details...
        </div>
      }
    >
      <ServerShell>
        <CitizenComplaintDetailLoader params={params} />
      </ServerShell>
    </Suspense>
  );
}
