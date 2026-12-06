import React, { Suspense } from "react";
import { ServerShell } from "@/components/layout/server-shell";
import { AuthorityGuardCard } from "@/components/dashboard/authority-guard";
import { ComplaintsTable } from "@/components/complaints/complaints-table";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import { listComplaints } from "@/lib/services/civic-service";

async function ComplaintsPageContent() {
  const user = await getCurrentUserProfile();
  if (!user || !isAuthorityRole(user.role)) {
    return (
      <AuthorityGuardCard
        isSignedIn={Boolean(user)}
        currentRole={user?.role}
      />
    );
  }

  const complaints = await listComplaints(user, { sort: "severity" });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[#f1f5f3]">
          Municipal Complaint Operations
        </h1>
        <p className="text-xs text-[#98aba2] mt-1">
          Search, filter, prioritize, inspect AI triage, and route incoming citizen reports
        </p>
      </div>
      <ComplaintsTable complaints={complaints} />
    </div>
  );
}

export default function ComplaintsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading complaints...
        </div>
      }
    >
      <ServerShell>
        <ComplaintsPageContent />
      </ServerShell>
    </Suspense>
  );
}
