import React, { Suspense } from "react";
import { ServerShell } from "@/components/layout/server-shell";
import { CitizenPortalView } from "@/components/complaints/citizen-portal-view";
import { getCurrentUserProfile } from "@/lib/services/auth-service";
import { listComplaints } from "@/lib/services/civic-service";

async function CitizenPortalContent() {
  const user = await getCurrentUserProfile();
  const complaints = await listComplaints(user);
  return <CitizenPortalView user={user} complaints={complaints} />;
}

export default function CitizenPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading Citizen Portal...
        </div>
      }
    >
      <ServerShell>
        <CitizenPortalContent />
      </ServerShell>
    </Suspense>
  );
}
