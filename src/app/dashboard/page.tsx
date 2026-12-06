import React, { Suspense } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Clock,
  FileWarning,
  GitMerge,
  Layers,
  MapPin,
} from "lucide-react";
import { ServerShell } from "@/components/layout/server-shell";
import { AuthorityGuardCard } from "@/components/dashboard/authority-guard";
import { CivicMap } from "@/components/maps/civic-map";
import {
  DemoDataBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/complaints/status-badges";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import {
  getDashboardSummary,
  listComplaints,
} from "@/lib/services/civic-service";
import { formatRelativeTime } from "@/lib/utils/cn";

async function DashboardContent() {
  const user = await getCurrentUserProfile();
  if (!user || !isAuthorityRole(user.role)) {
    return (
      <AuthorityGuardCard
        isSignedIn={Boolean(user)}
        currentRole={user?.role}
      />
    );
  }

  const [summary, complaints] = await Promise.all([
    getDashboardSummary(user),
    listComplaints(user, { sort: "severity" }),
  ]);

  const highPriorityOpen = complaints
    .filter(
      (c) =>
        c.status !== "resolved" &&
        c.status !== "rejected" &&
        (c.priority === "Critical" || c.priority === "High")
    )
    .slice(0, 5);

  const recentReports = [...complaints]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6);

  const metrics = [
    {
      label: "Total Reports",
      value: summary.total_complaints,
      icon: Layers,
      accent: "text-[#f1f5f3]",
    },
    {
      label: "Open Queue",
      value: summary.open_complaints,
      icon: FileWarning,
      accent: "text-amber-300",
    },
    {
      label: "Critical Incidents",
      value: summary.critical_complaints,
      icon: AlertOctagon,
      accent: "text-red-400",
    },
    {
      label: "Resolved",
      value: summary.resolved_complaints,
      icon: CheckCircle2,
      accent: "text-emerald-400",
    },
    {
      label: "Avg Resolution",
      value:
        summary.avg_resolution_hours !== null
          ? `${summary.avg_resolution_hours}h`
          : "N/A",
      icon: Clock,
      accent: "text-[#b9f33d]",
    },
    {
      label: "Pending Duplicates",
      value: summary.pending_duplicates,
      icon: GitMerge,
      accent: "text-amber-300",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#f1f5f3]">
            Authority Operations Command Center
          </h1>
          <p className="text-xs text-[#98aba2] mt-0.5">
            Live civic intelligence, geospatial triage, and departmental routing
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={summary.data_source === "supabase" ? "default" : "high"}>
            Source:{" "}
            {summary.data_source === "supabase"
              ? "Live PostgreSQL"
              : "Local Demo Store"}
          </Badge>
          <Button asChild size="sm" variant="secondary">
            <Link href="/complaints">Manage All Complaints</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/analytics">Full Analytics</Link>
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} className="bg-[#101815]">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center justify-between text-xs text-[#8ca097]">
                  <span>{m.label}</span>
                  <Icon className="h-4 w-4 text-[#7c9288]" />
                </div>
                <div className={`mt-2 text-2xl font-semibold font-mono ${m.accent}`}>
                  {m.value}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* City Intelligence & High-Priority Queue */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2 border-[#253a30] bg-[#111b17]">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-[#b9f33d]">
                <BrainCircuit className="h-4 w-4" />
                Actionable City Intelligence
              </CardTitle>
              <Badge variant="muted">Data-Driven</Badge>
            </div>
            <CardDescription>
              {summary.city_intelligence_summary.headline}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <h4 className="font-semibold text-[#f1f5f3] uppercase tracking-wider text-[10px]">
                Emerging Clusters & Signals
              </h4>
              <ul className="space-y-1.5 text-[#c7d4cd]">
                {summary.city_intelligence_summary.emerging_clusters.map(
                  (item, idx) => (
                    <li key={idx}>• {item}</li>
                  )
                )}
              </ul>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-semibold text-[#f1f5f3] uppercase tracking-wider text-[10px]">
                Recommended Operational Actions
              </h4>
              <ul className="space-y-1.5 text-[#b9f33d]">
                {summary.city_intelligence_summary.recommendations.map(
                  (rec, idx) => (
                    <li key={idx}>&rarr; {rec}</li>
                  )
                )}
              </ul>
            </div>

            {summary.hotspots.length > 0 && (
              <div className="space-y-1.5 border-t border-[#203029] pt-3">
                <h4 className="font-semibold text-[#f1f5f3] uppercase tracking-wider text-[10px]">
                  Top Spatial Hotspots
                </h4>
                <div className="grid grid-cols-1 gap-1.5">
                  {summary.hotspots.slice(0, 3).map((spot, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded border border-[#22322b] bg-[#0d1412] px-2.5 py-1.5"
                    >
                      <span className="truncate text-[#f1f5f3] flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-amber-400 shrink-0" />
                        {spot.area}
                      </span>
                      <span className="font-mono text-[11px] text-[#98aba2] shrink-0">
                        {spot.count} rep • avg {spot.avg_severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[10px] text-[#7c9288] border-t border-[#203029] pt-2">
              {summary.city_intelligence_summary.disclaimer}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>High-Priority Triage Queue</CardTitle>
              <CardDescription>
                Open Critical and High severity reports sorted by composite score
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/complaints?sort=severity">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {highPriorityOpen.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#98aba2]">
                No open Critical or High priority incidents in queue.
              </p>
            ) : (
              highPriorityOpen.map((c) => (
                <Link
                  key={c.id}
                  href={`/complaints/${c.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[#22322b] bg-[#0d1412] p-3 hover:border-[#b9f33d]/45 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-[#b9f33d]">
                        {c.complaint_number}
                      </span>
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                      {c.is_demo && <DemoDataBadge />}
                    </div>
                    <p className="text-xs font-medium text-[#f1f5f3] truncate">
                      {c.title}
                    </p>
                    <p className="text-[11px] text-[#8ca097] truncate">
                      {c.address} • {c.assignment?.department_name ?? "Unassigned"}
                    </p>
                  </div>
                  <div className="flex sm:flex-col items-end justify-between shrink-0">
                    <span className="font-mono text-sm font-bold text-[#f1f5f3]">
                      {c.severity_score}/100
                    </span>
                    <span className="text-[10px] text-[#7c9288]">
                      {formatRelativeTime(c.created_at)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Geospatial Intelligence Map */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Geospatial Intelligence Map</CardTitle>
            <CardDescription>
              Interactive OpenStreetMap view with severity markers, clustering, and hotspot zones
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/map">Expand Full Map</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <CivicMap complaints={complaints} heightClass="h-[420px]" />
        </CardContent>
      </Card>

      {/* Recent Incoming Signals */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Citizen Signals</CardTitle>
          <CardDescription>
            Latest submitted complaints across all categories
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#22322b] text-[11px] uppercase tracking-wider text-[#7c9288]">
                <tr>
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Issue</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Priority</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Department</th>
                  <th className="py-2">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b2822]">
                {recentReports.map((c) => (
                  <tr key={c.id} className="hover:bg-[#131d19]">
                    <td className="py-2.5 pr-3 font-mono text-[#b9f33d]">
                      <Link href={`/complaints/${c.id}`} className="hover:underline">
                        {c.complaint_number}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3 max-w-[260px] truncate text-[#f1f5f3]">
                      {c.title}{" "}
                      {c.is_demo && (
                        <span className="ml-1">
                          <DemoDataBadge />
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-[#98aba2]">{c.category}</td>
                    <td className="py-2.5 pr-3">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-2.5 pr-3 text-[#98aba2]">
                      {c.assignment?.department_name ?? "Unassigned"}
                    </td>
                    <td className="py-2.5 text-[#7c9288]">
                      {formatRelativeTime(c.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading Authority Command Center...
        </div>
      }
    >
      <ServerShell>
        <DashboardContent />
      </ServerShell>
    </Suspense>
  );
}
