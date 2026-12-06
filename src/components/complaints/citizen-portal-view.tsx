"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  FilePlus2,
  MapPin,
  Search,
  Clock,
  ArrowRight,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AiStatusBadge,
  DemoDataBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/complaints/status-badges";
import { formatRelativeTime } from "@/lib/utils/cn";
import type { ComplaintRecord, UserProfile } from "@/types/civic";

const PROGRESS_STAGES = [
  "submitted",
  "under_review",
  "assigned",
  "in_progress",
  "resolved",
] as const;

export function CitizenPortalView({
  user,
  complaints,
}: {
  user: UserProfile | null;
  complaints: ComplaintRecord[];
}) {
  const [search, setSearch] = useState("");
  const [viewTab, setViewTab] = useState<"mine" | "sample">(
    user ? "mine" : "sample"
  );

  const myReports = useMemo(
    () =>
      complaints.filter(
        (c) => !c.is_demo && user && c.user_id === user.id
      ),
    [complaints, user]
  );

  const sampleReports = useMemo(
    () => complaints.filter((c) => c.is_demo),
    [complaints]
  );

  const displayed = useMemo(() => {
    const base = viewTab === "mine" ? myReports : sampleReports;
    if (!search.trim()) return base;
    const q = search.trim().toLowerCase();
    return base.filter(
      (c) =>
        c.complaint_number.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
    );
  }, [viewTab, myReports, sampleReports, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[#f1f5f3]">
            Citizen Portal & Complaint Tracker
          </h1>
          <p className="text-xs text-[#98aba2] mt-1">
            Report urban issues, track automated triage, and monitor municipal resolution progress.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!user && (
            <Button asChild variant="outline">
              <Link href="/login">
                <UserCheck className="h-4 w-4" />
                Sign In to Track Yours
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link href="/citizen/report">
              <FilePlus2 className="h-4 w-4" />
              Report New Issue
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-md border border-[#22322b] bg-[#111916] p-1">
          <button
            type="button"
            onClick={() => setViewTab("mine")}
            className={`rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
              viewTab === "mine"
                ? "bg-[#172821] text-[#b9f33d]"
                : "text-[#98aba2] hover:text-[#f1f5f3]"
            }`}
          >
            My Submissions ({myReports.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab("sample")}
            className={`rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
              viewTab === "sample"
                ? "bg-[#172821] text-[#b9f33d]"
                : "text-[#98aba2] hover:text-[#f1f5f3]"
            }`}
          >
            Sample City Feed ({sampleReports.length})
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#6c7f76]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Track by ID (e.g. CS-2026-1002) or street..."
            className="pl-8"
          />
        </div>
      </div>

      {viewTab === "mine" && !user ? (
        <Card>
          <CardHeader>
            <CardTitle>Sign in to view your private submissions</CardTitle>
            <CardDescription>
              Citizen reports are protected by Row Level Security so only you and authorized city officials can view them.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild size="sm">
              <Link href="/login">Sign In / Register</Link>
            </Button>
          </CardContent>
        </Card>
      ) : displayed.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <p className="text-sm font-medium text-[#f1f5f3]">
              {viewTab === "mine"
                ? "You have not submitted any complaints yet."
                : "No matching sample complaints found."}
            </p>
            <p className="text-xs text-[#98aba2]">
              Submit a new urban issue report with photo evidence and location to see AI triage in action.
            </p>
            {viewTab === "mine" && (
              <Button asChild size="sm">
                <Link href="/citizen/report">Report an Issue</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {displayed.map((item) => {
            const stageIdx = PROGRESS_STAGES.indexOf(
              item.status as (typeof PROGRESS_STAGES)[number]
            );
            return (
              <Card
                key={item.id}
                className="hover:border-[#324b40] transition-colors"
              >
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-[#b9f33d]">
                        {item.complaint_number}
                      </span>
                      <StatusBadge status={item.status} />
                      <PriorityBadge priority={item.priority} />
                      {item.is_demo && <DemoDataBadge />}
                    </div>
                    <AiStatusBadge aiStatus={item.ai_status} />
                  </div>
                  <CardTitle className="text-sm pt-2">{item.title}</CardTitle>
                </CardHeader>

                <CardContent className="space-y-3">
                  <p className="text-xs text-[#98aba2] line-clamp-2">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8ca097]">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#b9f33d]" />
                      {item.address}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </div>

                  {/* Visual Resolution Progress Bar */}
                  {item.status !== "rejected" && (
                    <div className="grid grid-cols-5 gap-1 pt-1">
                      {PROGRESS_STAGES.map((stage, idx) => (
                        <div key={stage} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              stageIdx >= idx ? "bg-[#b9f33d]" : "bg-[#1e2d26]"
                            }`}
                          />
                          <div className="text-[9px] uppercase tracking-wider text-[#7c9288] truncate">
                            {stage.replace("_", " ")}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-[#1e2d26] pt-2.5 text-xs">
                    <span className="text-[#98aba2]">
                      Dept:{" "}
                      <strong className="text-[#f1f5f3]">
                        {item.assignment?.department_name ??
                          item.ai_analysis?.recommended_department ??
                          "Pending Routing"}
                      </strong>
                    </span>
                    <Link
                      href={`/citizen/complaints/${item.id}`}
                      className="inline-flex items-center gap-1 font-medium text-[#b9f33d] hover:underline"
                    >
                      Details <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
