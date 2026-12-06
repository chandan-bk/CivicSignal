import React, { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  GitMerge,
  Layers,
  MapPin,
  Radio,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { ServerShell } from "@/components/layout/server-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Report",
    desc: "Citizens submit photo evidence, GPS coordinates, and issue context in a guided workflow.",
    icon: MapPin,
  },
  {
    step: "02",
    title: "Understand",
    desc: "Server-side Gemini multimodal AI classifies issues, extracts risk cues, and flags uncertainty.",
    icon: BrainCircuit,
  },
  {
    step: "03",
    title: "Prioritize",
    desc: "Explainable severity engine weighs safety impact, cluster density, location context, and age.",
    icon: ShieldAlert,
  },
  {
    step: "04",
    title: "Route",
    desc: "Duplicate detector links nearby reports and routes incidents to the right municipal department.",
    icon: GitMerge,
  },
  {
    step: "05",
    title: "Resolve",
    desc: "Authorities track SLAs, audit status history, and notify citizens through closure.",
    icon: CheckCircle2,
  },
];

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b100e] flex items-center justify-center text-xs text-[#98aba2]">
          Loading CivicSignal...
        </div>
      }
    >
      <ServerShell>
        <div className="space-y-10 py-4">
          {/* Hero */}
          <section className="rounded-xl border border-[#22342c] bg-gradient-to-br from-[#121d18] via-[#0e1613] to-[#0b100e] p-6 sm:p-10">
            <div className="max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#b9f33d]/30 bg-[#b9f33d]/10 px-3 py-1 text-xs font-medium text-[#b9f33d]">
                <Radio className="h-3.5 w-3.5" />
                CivicSignal Urban Intelligence Platform
              </div>

              <h1 className="text-3xl font-semibold tracking-tight text-[#f1f5f3] sm:text-4xl">
                Turning citizen signals into smarter civic action.
              </h1>

              <p className="text-sm sm:text-base text-[#98aba2] leading-relaxed">
                CivicSignal transforms citizen-reported urban infrastructure issues into structured,
                deduplicated, and explainably prioritized intelligence—connecting residents and municipal
                operations in one unified command platform.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg">
                  <Link href="/citizen/report">
                    Report a Civic Issue
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg">
                  <Link href="/citizen">Citizen Portal & Tracker</Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/dashboard">Authority Command Center</Link>
                </Button>
              </div>
            </div>
          </section>

          {/* Core Concept Pipeline */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#f1f5f3]">
                  Operational Pipeline
                </h2>
                <p className="text-xs text-[#98aba2]">
                  Report &rarr; Understand &rarr; Prioritize &rarr; Route &rarr; Resolve
                </p>
              </div>
              <Badge variant="default">
                <Sparkles className="h-3 w-3" />
                Human-in-the-Loop AI
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {PIPELINE_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.step} className="bg-[#101815]">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-[#b9f33d]">
                          {item.step}
                        </span>
                        <Icon className="h-4 w-4 text-[#98aba2]" />
                      </div>
                      <CardTitle className="pt-1">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-[#98aba2] leading-relaxed">
                        {item.desc}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* Dual Experience Cards */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card className="border-[#24382f] bg-[#111b17]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="default">Citizen Experience</Badge>
                  <MapPin className="h-4 w-4 text-[#b9f33d]" />
                </div>
                <CardTitle className="text-base pt-2">
                  Guided Civic Reporting & Real-Time Tracking
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-xs text-[#98aba2]">
                  <li>• Upload photographic evidence with strict format & size validation.</li>
                  <li>• Capture GPS coordinates or select exact intersection on OpenStreetMap.</li>
                  <li>• Receive an instant tracking ID (CS-2026-XXXX) and preliminary AI triage.</li>
                  <li>• Track department assignment, audit status timeline, and resolution updates.</li>
                </ul>
                <div className="flex gap-2">
                  <Button asChild size="sm">
                    <Link href="/citizen/report">Start Report</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/citizen">View My Reports</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#24382f] bg-[#111b17]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="high">Authority Command Center</Badge>
                  <Layers className="h-4 w-4 text-amber-400" />
                </div>
                <CardTitle className="text-base pt-2">
                  Geospatial Triage, Deduplication & SLA Analytics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-xs text-[#98aba2]">
                  <li>• Monitor critical incidents, spatial hotspots, and clustered city map pins.</li>
                  <li>• Inspect AI reasoning, confidence, and override scores with full audit logs.</li>
                  <li>• Review geospatial + NLP duplicate candidates before dispatching crews.</li>
                  <li>• Assign municipal departments and monitor SLA resolution analytics.</li>
                </ul>
                <div className="flex gap-2">
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/dashboard">Open Command Center</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/login">Authority Sign In</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>
        </div>
      </ServerShell>
    </Suspense>
  );
}
