"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import {
  AlertTriangle,
  ExternalLink,
  Layers,
  MapPin,
  Search,
} from "lucide-react";
import { Input, SelectNative } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  PriorityBadge,
  StatusBadge,
  DemoDataBadge,
} from "@/components/complaints/status-badges";
import {
  CIVIC_CATEGORIES,
  COMPLAINT_STATUSES,
  PRIORITY_LEVELS,
  type ComplaintRecord,
  type PriorityLevel,
} from "@/types/civic";

function getPriorityColor(priority: PriorityLevel): string {
  switch (priority) {
    case "Critical":
      return "#ef4444";
    case "High":
      return "#f59e0b";
    case "Medium":
      return "#b9f33d";
    case "Low":
      return "#10b981";
  }
}

function ZoomListener({ onZoom }: { onZoom: (zoom: number) => void }) {
  useMapEvents({
    zoomend(e) {
      onZoom(e.target.getZoom());
    },
  });
  return null;
}

interface ClusterBucket {
  id: string;
  latitude: number;
  longitude: number;
  items: ComplaintRecord[];
  highestPriority: PriorityLevel;
}

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

function clusterComplaints(
  items: ComplaintRecord[],
  zoom: number
): ClusterBucket[] {
  // At high zoom (>= 15), show individual pins directly
  if (zoom >= 15) {
    return items.map((item) => ({
      id: item.id,
      latitude: item.latitude!,
      longitude: item.longitude!,
      items: [item],
      highestPriority: item.priority,
    }));
  }

  // Grid cell size shrinks as zoom increases
  const gridDeg = 0.08 / Math.pow(2, Math.max(0, zoom - 10));
  const map = new Map<string, ClusterBucket>();

  for (const item of items) {
    if (typeof item.latitude !== "number" || typeof item.longitude !== "number") {
      continue;
    }
    const gx = Math.floor(item.latitude / gridDeg);
    const gy = Math.floor(item.longitude / gridDeg);
    const key = `${gx}:${gy}`;
    const existing = map.get(key);
    if (existing) {
      existing.items.push(item);
      const count = existing.items.length;
      existing.latitude =
        (existing.latitude * (count - 1) + item.latitude) / count;
      existing.longitude =
        (existing.longitude * (count - 1) + item.longitude) / count;
      if (
        PRIORITY_RANK[item.priority] > PRIORITY_RANK[existing.highestPriority]
      ) {
        existing.highestPriority = item.priority;
      }
    } else {
      map.set(key, {
        id: key,
        latitude: item.latitude,
        longitude: item.longitude,
        items: [item],
        highestPriority: item.priority,
      });
    }
  }

  return Array.from(map.values());
}

export function CivicMapClient({
  complaints,
  heightClass = "h-[540px]",
  showFilters = true,
  detailBasePath = "/complaints",
}: {
  complaints: ComplaintRecord[];
  heightClass?: string;
  showFilters?: boolean;
  detailBasePath?: string;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [showHotspots, setShowHotspots] = useState(true);
  const [zoom, setZoom] = useState(13);

  const geoComplaints = useMemo(() => {
    return complaints.filter((c) => {
      if (typeof c.latitude !== "number" || typeof c.longitude !== "number") {
        return false;
      }
      if (category !== "all" && c.category !== category) return false;
      if (priority !== "all" && c.priority !== priority) return false;
      if (status !== "all" && c.status !== status) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          c.address.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.complaint_number.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [complaints, category, priority, status, search]);

  const clusters = useMemo(
    () => clusterComplaints(geoComplaints, zoom),
    [geoComplaints, zoom]
  );

  const center = useMemo<[number, number]>(() => {
    if (geoComplaints.length === 0) return [37.7749, -122.4194];
    const lat =
      geoComplaints.reduce((sum, c) => sum + (c.latitude ?? 0), 0) /
      geoComplaints.length;
    const lng =
      geoComplaints.reduce((sum, c) => sum + (c.longitude ?? 0), 0) /
      geoComplaints.length;
    return [lat, lng];
  }, [geoComplaints]);

  const hotspots = useMemo(() => {
    const groups = new Map<
      string,
      { lat: number; lng: number; count: number; maxSeverity: number }
    >();
    for (const c of geoComplaints) {
      const key = `${c.latitude!.toFixed(3)}:${c.longitude!.toFixed(3)}`;
      const prev = groups.get(key);
      if (prev) {
        prev.count += 1;
        prev.maxSeverity = Math.max(prev.maxSeverity, c.severity_score);
      } else {
        groups.set(key, {
          lat: c.latitude!,
          lng: c.longitude!,
          count: 1,
          maxSeverity: c.severity_score,
        });
      }
    }
    return Array.from(groups.values()).filter(
      (h) => h.count > 1 || h.maxSeverity >= 85
    );
  }, [geoComplaints]);

  return (
    <div className="space-y-3">
      {showFilters && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#6c7f76]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search street, intersection, or complaint ID..."
              className="pl-8"
            />
          </div>
          <SelectNative
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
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
            aria-label="Filter by severity priority"
          >
            <option value="all">All Severities</option>
            {PRIORITY_LEVELS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </SelectNative>
          <div className="flex items-center gap-2">
            <SelectNative
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </SelectNative>
            <button
              type="button"
              onClick={() => setShowHotspots((v) => !v)}
              className={`shrink-0 rounded-md border px-2.5 py-2 text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                showHotspots
                  ? "border-[#b9f33d]/40 bg-[#b9f33d]/15 text-[#b9f33d]"
                  : "border-[#263830] bg-[#0d1412] text-[#98aba2]"
              }`}
              title="Toggle geographic hotspot zones"
            >
              <Layers className="h-3.5 w-3.5" />
              Hotspots
            </button>
          </div>
        </div>
      )}

      <div className="relative overflow-hidden rounded-lg border border-[#22322b]">
        <div className={`${heightClass} w-full`}>
          <MapContainer
            center={center}
            zoom={13}
            scrollWheelZoom={true}
            className="h-full w-full z-10"
          >
            <ZoomListener onZoom={setZoom} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {showHotspots &&
              hotspots.map((spot, idx) => (
                <Circle
                  key={`hotspot-${idx}`}
                  center={[spot.lat, spot.lng]}
                  radius={spot.count > 1 ? 260 : 180}
                  pathOptions={{
                    color: spot.maxSeverity >= 85 ? "#ef4444" : "#f59e0b",
                    fillColor: spot.maxSeverity >= 85 ? "#ef4444" : "#f59e0b",
                    fillOpacity: 0.14,
                    weight: 1,
                    dashArray: "4 4",
                  }}
                />
              ))}

            {clusters.map((cluster) => {
              const color = getPriorityColor(cluster.highestPriority);
              const isCluster = cluster.items.length > 1;

              return (
                <CircleMarker
                  key={cluster.id}
                  center={[cluster.latitude, cluster.longitude]}
                  radius={isCluster ? 14 + Math.min(8, cluster.items.length * 2) : 9}
                  pathOptions={{
                    color: "#0b100e",
                    weight: 2,
                    fillColor: color,
                    fillOpacity: 0.9,
                  }}
                >
                  <Popup maxWidth={300}>
                    {isCluster ? (
                      <div className="space-y-2 py-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#b9f33d]">
                            Cluster: {cluster.items.length} Civic Reports
                          </span>
                          <PriorityBadge priority={cluster.highestPriority} />
                        </div>
                        <p className="text-[11px] text-[#98aba2]">
                          Zoom in to separate markers or inspect individual reports:
                        </p>
                        <div className="space-y-1.5 max-h-44 overflow-y-auto">
                          {cluster.items.map((item) => (
                            <Link
                              key={item.id}
                              href={`${detailBasePath}/${item.id}`}
                              className="block rounded border border-[#24352e] bg-[#0e1513] p-2 hover:border-[#b9f33d]/50"
                            >
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-mono text-[#b9f33d]">
                                  {item.complaint_number}
                                </span>
                                <span className="text-[#98aba2]">
                                  Score {item.severity_score}
                                </span>
                              </div>
                              <p className="text-xs font-medium text-[#f1f5f3] line-clamp-1 mt-0.5">
                                {item.title}
                              </p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : (
                      (() => {
                        const item = cluster.items[0];
                        return (
                          <div className="space-y-2 py-1 min-w-[220px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-xs font-semibold text-[#b9f33d]">
                                {item.complaint_number}
                              </span>
                              <PriorityBadge priority={item.priority} />
                              <StatusBadge status={item.status} />
                              {item.is_demo && <DemoDataBadge />}
                            </div>
                            <p className="text-xs font-semibold text-[#f1f5f3]">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#98aba2] flex items-start gap-1">
                              <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-[#b9f33d]" />
                              {item.address}
                            </p>
                            <div className="flex items-center justify-between border-t border-[#22322b] pt-2 text-[11px]">
                              <span className="text-[#98aba2]">
                                Severity:{" "}
                                <strong className="text-[#f1f5f3]">
                                  {item.severity_score}/100
                                </strong>
                              </span>
                              <Link
                                href={`${detailBasePath}/${item.id}`}
                                className="inline-flex items-center gap-1 font-medium text-[#b9f33d] hover:underline"
                              >
                                Inspect <ExternalLink className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        );
                      })()
                    )}
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>

        {/* Map Legend Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#22322b] bg-[#0e1513] px-3 py-2 text-[11px] text-[#98aba2]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Critical
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> High
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#b9f33d]" /> Medium
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Low
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="muted">
              {geoComplaints.length} mapped coordinate
              {geoComplaints.length === 1 ? "" : "s"}
            </Badge>
            {geoComplaints.some((c) => c.is_demo) && (
              <span className="flex items-center gap-1 text-[#8ca097]">
                <AlertTriangle className="h-3 w-3 text-amber-400" />
                Includes labeled Sample Data pins
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
