"use client";

import dynamic from "next/dynamic";
import type { ComplaintRecord } from "@/types/civic";

const CivicMapClient = dynamic(
  () => import("./civic-map-client").then((m) => m.CivicMapClient),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[540px] w-full items-center justify-center rounded-lg border border-[#22322b] bg-[#0e1513] text-xs text-[#98aba2]">
        Loading OpenStreetMap geospatial layer...
      </div>
    ),
  }
);

export function CivicMap(props: {
  complaints: ComplaintRecord[];
  heightClass?: string;
  showFilters?: boolean;
  detailBasePath?: string;
}) {
  return <CivicMapClient {...props} />;
}
