import React, { Suspense } from "react";
import { Building2, Clock } from "lucide-react";
import { ServerShell } from "@/components/layout/server-shell";
import { AuthorityGuardCard } from "@/components/dashboard/authority-guard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import {
  getDashboardSummary,
  listDepartments,
} from "@/lib/services/civic-service";

async function DepartmentsPageContent() {
  const user = await getCurrentUserProfile();
  if (!user || !isAuthorityRole(user.role)) {
    return (
      <AuthorityGuardCard
        isSignedIn={Boolean(user)}
        currentRole={user?.role}
      />
    );
  }

  const [departments, summary] = await Promise.all([
    listDepartments(),
    getDashboardSummary(user),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#f1f5f3]">
          Municipal Departments & SLA Targets
        </h1>
        <p className="text-xs text-[#98aba2] mt-1">
          Departmental routing directory, response SLAs, and live queue workload.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {departments.map((dept) => {
          const perf = summary.department_performance.find(
            (p) => p.department === dept.name
          );
          const openCount = (perf?.assigned ?? 0) - (perf?.resolved ?? 0);
          return (
            <Card key={dept.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Building2 className="h-4 w-4 text-[#b9f33d]" />
                  <Badge variant="muted">
                    <Clock className="h-3 w-3" />
                    SLA {dept.sla_hours}h
                  </Badge>
                </div>
                <CardTitle className="pt-2">{dept.name}</CardTitle>
                <CardDescription>{dept.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-2 rounded-md border border-[#203029] bg-[#0d1412] p-2.5 text-center text-xs">
                  <div>
                    <div className="font-mono text-base font-semibold text-[#f1f5f3]">
                      {perf?.assigned ?? 0}
                    </div>
                    <div className="text-[10px] text-[#7c9288]">Assigned</div>
                  </div>
                  <div>
                    <div className="font-mono text-base font-semibold text-amber-300">
                      {Math.max(0, openCount)}
                    </div>
                    <div className="text-[10px] text-[#7c9288]">Active</div>
                  </div>
                  <div>
                    <div className="font-mono text-base font-semibold text-emerald-400">
                      {perf?.resolved ?? 0}
                    </div>
                    <div className="text-[10px] text-[#7c9288]">Resolved</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function DepartmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading departments...
        </div>
      }
    >
      <ServerShell>
        <DepartmentsPageContent />
      </ServerShell>
    </Suspense>
  );
}
