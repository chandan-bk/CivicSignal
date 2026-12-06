"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, GitMerge, Search } from "lucide-react";
import { Input, SelectNative } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  AiStatusBadge,
  DemoDataBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/complaints/status-badges";
import { formatRelativeTime } from "@/lib/utils/cn";
import {
  CIVIC_CATEGORIES,
  COMPLAINT_STATUSES,
  PRIORITY_LEVELS,
  type ComplaintRecord,
} from "@/types/civic";

export function ComplaintsTable({
  complaints,
}: {
  complaints: ComplaintRecord[];
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<"newest" | "severity" | "oldest">("severity");

  const filtered = useMemo(() => {
    const list = complaints.filter((c) => {
      if (category !== "all" && c.category !== category) return false;
      if (priority !== "all" && c.priority !== priority) return false;
      if (status !== "all" && c.status !== status) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          c.complaint_number.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    if (sort === "severity") {
      list.sort((a, b) => b.severity_score - a.severity_score);
    } else if (sort === "oldest") {
      list.sort((a, b) => a.created_at.localeCompare(b.created_at));
    } else {
      list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return list;
  }, [complaints, search, category, priority, status, sort]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#6c7f76]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, address, description..."
            className="pl-8"
          />
        </div>
        <SelectNative
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter category"
        >
          <option value="all">All Categories</option>
          {CIVIC_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectNative>
        <SelectNative
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          aria-label="Filter priority"
        >
          <option value="all">All Priorities</option>
          {PRIORITY_LEVELS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </SelectNative>
        <SelectNative
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter status"
        >
          <option value="all">All Statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </SelectNative>
        <SelectNative
          value={sort}
          onChange={(e) =>
            setSort(e.target.value as "newest" | "severity" | "oldest")
          }
          aria-label="Sort complaints"
        >
          <option value="severity">Sort: Highest Severity</option>
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
        </SelectNative>
      </div>

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#98aba2]">
              No complaints match the current filter criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#22322b] bg-[#0e1513] text-[11px] uppercase tracking-wider text-[#7c9288]">
                  <tr>
                    <th className="px-4 py-3">Tracking ID</th>
                    <th className="px-4 py-3">Title & Location</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">AI / Links</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1b2822]">
                  {filtered.map((c) => {
                    const pendingDups = (c.duplicates ?? []).filter(
                      (d) => d.review_status === "pending"
                    ).length;
                    return (
                      <tr key={c.id} className="hover:bg-[#141f1b]">
                        <td className="px-4 py-3 font-mono font-semibold text-[#b9f33d] whitespace-nowrap">
                          {c.complaint_number}
                          <div className="text-[10px] font-sans font-normal text-[#7c9288]">
                            {formatRelativeTime(c.created_at)}
                          </div>
                        </td>
                        <td className="px-4 py-3 max-w-[280px]">
                          <div className="font-medium text-[#f1f5f3] truncate flex items-center gap-1.5">
                            <span className="truncate">{c.title}</span>
                            {c.is_demo && <DemoDataBadge />}
                          </div>
                          <div className="text-[11px] text-[#8ca097] truncate">
                            {c.address}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#c7d4cd] whitespace-nowrap">
                          {c.category}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <PriorityBadge priority={c.priority} />
                            <span className="font-mono text-[#f1f5f3]">
                              {c.severity_score}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <AiStatusBadge aiStatus={c.ai_status} />
                            {pendingDups > 0 && (
                              <span
                                className="inline-flex items-center gap-0.5 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300"
                                title="Potential duplicates awaiting review"
                              >
                                <GitMerge className="h-3 w-3" />
                                {pendingDups}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#98aba2] whitespace-nowrap">
                          {c.assignment?.department_name ?? "Unassigned"}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Link
                            href={`/complaints/${c.id}`}
                            className="inline-flex items-center gap-1 rounded border border-[#283c33] bg-[#14201b] px-2.5 py-1 text-xs font-medium text-[#b9f33d] hover:border-[#b9f33d]/50"
                          >
                            Open <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
