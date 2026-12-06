import React, { Suspense } from "react";
import { ServerShell } from "@/components/layout/server-shell";
import { ReportWizard } from "@/components/complaints/report-wizard";
import { getCurrentUserProfile } from "@/lib/services/auth-service";

async function ReportPageContent() {
  const user = await getCurrentUserProfile();
  return <ReportWizard isAuthenticated={Boolean(user)} />;
}

export default function CitizenReportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading reporting wizard...
        </div>
      }
    >
      <ServerShell>
        <ReportPageContent />
      </ServerShell>
    </Suspense>
  );
}
