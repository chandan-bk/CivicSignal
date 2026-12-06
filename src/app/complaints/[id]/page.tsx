import React, { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BrainCircuit,
  Clock,
  MapPin,
  ShieldAlert,
} from "lucide-react";
import { ServerShell } from "@/components/layout/server-shell";
import { AuthorityGuardCard } from "@/components/dashboard/authority-guard";
import { AuthorityComplaintActions } from "@/components/complaints/authority-complaint-actions";
import { CivicMap } from "@/components/maps/civic-map";
import {
  AiStatusBadge,
  DemoDataBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/complaints/status-badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import {
  getComplaintById,
  listDepartments,
} from "@/lib/services/civic-service";
import { formatRelativeTime, formatStatusLabel } from "@/lib/utils/cn";

async function AuthorityComplaintDetailContent({ id }: { id: string }) {
  const user = await getCurrentUserProfile();
  if (!user || !isAuthorityRole(user.role)) {
    return (
      <AuthorityGuardCard
        isSignedIn={Boolean(user)}
        currentRole={user?.role}
      />
    );
  }

  const [complaint, departments] = await Promise.all([
    getComplaintById(id, user),
    listDepartments(),
  ]);

  if (!complaint) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle>Complaint Not Found</CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild size="sm">
            <Link href="/complaints">Back to Complaints</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const ai = complaint.ai_analysis;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/complaints">
            <ArrowLeft className="h-4 w-4" />
            Back to Complaint Queue
          </Link>
        </Button>
        <div className="flex items-center gap-2 text-xs text-[#98aba2]">
          <span>Reporter: {complaint.reporter_name ?? "Citizen"}</span>
          <span>•</span>
          <span>{formatRelativeTime(complaint.created_at)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Evidence, Map, AI Assessment, History */}
        <div className="lg:col-span-7 space-y-5">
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

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-[#22322b] bg-[#0d1412] p-3 text-xs">
                <div>
                  <span className="text-[#7c9288] block">Address</span>
                  <span className="text-[#f1f5f3] font-medium flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3.5 w-3.5 text-[#b9f33d]" />
                    {complaint.address}
                  </span>
                </div>
                <div>
                  <span className="text-[#7c9288] block">Coordinates</span>
                  <span className="font-mono text-[#f1f5f3] mt-0.5 block">
                    {typeof complaint.latitude === "number" &&
                    typeof complaint.longitude === "number"
                      ? `${complaint.latitude}, ${complaint.longitude}`
                      : "Manual address only"}
                  </span>
                </div>
              </div>

              {complaint.media && complaint.media.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#f1f5f3]">
                    Citizen Photo Evidence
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
                              alt="Citizen uploaded evidence"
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-[#b9f33d]">
                    <BrainCircuit className="h-4 w-4" />
                    AI Assessment: {ai.detected_issue}
                  </CardTitle>
                  <div className="flex items-center gap-1.5">
                    {ai.is_manual_override && (
                      <Badge variant="high">Authority Override</Badge>
                    )}
                    <Badge variant="muted">
                      Confidence {Math.round(ai.confidence * 100)}%
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[#7c9288]">Detected Category: </span>
                    <span className="text-[#f1f5f3] font-medium">
                      {ai.detected_category}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#7c9288]">Suggested Dept: </span>
                    <span className="text-[#f1f5f3] font-medium">
                      {ai.recommended_department}
                    </span>
                  </div>
                </div>
                <p className="text-[#f1f5f3]">{ai.explanation}</p>
                <p className="text-[#b9f33d]">
                  Recommended action: {ai.recommended_action}
                </p>
                {ai.uncertainty_note && (
                  <p className="rounded border border-[#22322b] bg-[#0d1412] p-2.5 text-[11px] text-[#98aba2]">
                    <ShieldAlert className="inline h-3.5 w-3.5 mr-1 text-amber-400" />
                    {ai.uncertainty_note}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {typeof complaint.latitude === "number" &&
            typeof complaint.longitude === "number" && (
              <Card>
                <CardHeader>
                  <CardTitle>Incident Location Pin</CardTitle>
                </CardHeader>
                <CardContent>
                  <CivicMap
                    complaints={[complaint]}
                    heightClass="h-[260px]"
                    showFilters={false}
                  />
                </CardContent>
              </Card>
            )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#b9f33d]" />
                Audit & Resolution History
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(complaint.status_history ?? []).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-4 border-l-2 border-[#b9f33d]/40 pl-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#f1f5f3]">
                      {formatStatusLabel(entry.new_status)}
                    </span>
                    {entry.changed_by_name && (
                      <span className="ml-2 text-[11px] text-[#7c9288]">
                        by {entry.changed_by_name}
                      </span>
                    )}
                    {entry.notes && (
                      <p className="text-[#98aba2] mt-0.5">{entry.notes}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-[#7c9288]">
                    {formatRelativeTime(entry.created_at)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Authority Actions, Duplicate Review, Breakdown */}
        <div className="lg:col-span-5">
          <AuthorityComplaintActions
            complaint={complaint}
            departments={departments}
          />
        </div>
      </div>
    </div>
  );
}

async function AuthorityComplaintDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AuthorityComplaintDetailContent id={id} />;
}

export default function AuthorityComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading complaint workbench...
        </div>
      }
    >
      <ServerShell>
        <AuthorityComplaintDetailLoader params={params} />
      </ServerShell>
    </Suspense>
  );
}
