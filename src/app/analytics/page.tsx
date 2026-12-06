import React, { Suspense } from "react";
import { ServerShell } from "@/components/layout/server-shell";
import { AuthorityGuardCard } from "@/components/dashboard/authority-guard";
import { AnalyticsCharts } from "@/components/analytics/analytics-charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import { getDashboardSummary } from "@/lib/services/civic-service";

async function AnalyticsPageContent() {
  const user = await getCurrentUserProfile();
  if (!user || !isAuthorityRole(user.role)) {
    return (
      <AuthorityGuardCard
        isSignedIn={Boolean(user)}
        currentRole={user?.role}
      />
    );
  }

  const summary = await getDashboardSummary(user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#f1f5f3]">
          Civic Operations Analytics
        </h1>
        <p className="text-xs text-[#98aba2] mt-1">
          Real-time metrics aggregated directly from stored municipal complaint records.
        </p>
      </div>

      <AnalyticsCharts summary={summary} />

      <Card>
        <CardHeader>
          <CardTitle>Geographic Hotspot Summary</CardTitle>
          <CardDescription>
            Concentrated complaint zones ranked by report volume and average severity
          </CardDescription>
        </CardHeader>
        <CardContent>
          {summary.hotspots.length === 0 ? (
            <p className="text-xs text-[#98aba2]">
              No geocoded complaints available yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#22322b] text-[11px] uppercase tracking-wider text-[#7c9288]">
                  <tr>
                    <th className="py-2 pr-4">Area / Intersection</th>
                    <th className="py-2 pr-4">Reports</th>
                    <th className="py-2 pr-4">Avg Severity</th>
                    <th className="py-2">Coordinates</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1b2822]">
                  {summary.hotspots.map((h, i) => (
                    <tr key={i}>
                      <td className="py-2.5 pr-4 font-medium text-[#f1f5f3]">
                        {h.area}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-[#b9f33d]">
                        {h.count}
                      </td>
                      <td className="py-2.5 pr-4 font-mono">
                        {h.avg_severity}/100
                      </td>
                      <td className="py-2.5 font-mono text-[#98aba2]">
                        {h.latitude}, {h.longitude}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading analytics...
        </div>
      }
    >
      <ServerShell>
        <AnalyticsPageContent />
      </ServerShell>
    </Suspense>
  );
}
