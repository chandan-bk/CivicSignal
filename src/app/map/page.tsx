import React, { Suspense } from "react";
import { ServerShell } from "@/components/layout/server-shell";
import { AuthorityGuardCard } from "@/components/dashboard/authority-guard";
import { CivicMap } from "@/components/maps/civic-map";
import {
  getCurrentUserProfile,
  isAuthorityRole,
} from "@/lib/services/auth-service";
import { listComplaints } from "@/lib/services/civic-service";

async function MapPageContent() {
  const user = await getCurrentUserProfile();
  if (!user || !isAuthorityRole(user.role)) {
    return (
      <AuthorityGuardCard
        isSignedIn={Boolean(user)}
        currentRole={user?.role}
      />
    );
  }

  const complaints = await listComplaints(user);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-[#f1f5f3]">
          Interactive City Issue Map
        </h1>
        <p className="text-xs text-[#98aba2] mt-1">
          Explore stored complaint coordinates, severity clusters, and urban hotspots via OpenStreetMap.
        </p>
      </div>
      <CivicMap complaints={complaints} heightClass="h-[620px]" showFilters />
    </div>
  );
}

export default function CityMapPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading geospatial map...
        </div>
      }
    >
      <ServerShell>
        <MapPageContent />
      </ServerShell>
    </Suspense>
  );
}
