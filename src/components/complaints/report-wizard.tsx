"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BrainCircuit,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  FileText,
  GitMerge,
  Loader2,
  MapPin,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, SelectNative, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LocationPicker } from "@/components/maps/location-picker";
import {
  AiStatusBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/complaints/status-badges";
import { validateImageFile } from "@/lib/validation/schemas";
import {
  CIVIC_CATEGORIES,
  type CivicCategory,
  type ComplaintRecord,
} from "@/types/civic";

const STEPS = [
  { id: 1, title: "Photo Evidence", icon: Camera },
  { id: 2, title: "Location", icon: MapPin },
  { id: 3, title: "Issue Details", icon: FileText },
  { id: 4, title: "Submit & Triage", icon: BrainCircuit },
] as const;

export function ReportWizard({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [step, setStep] = useState<number>(1);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locMessage, setLocMessage] = useState<string | null>(null);

  const [category, setCategory] = useState<CivicCategory>("Roads and potholes");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [progressStage, setProgressStage] = useState<string>("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    complaint: ComplaintRecord;
    aiWarning: string | null;
  } | null>(null);

  if (!isAuthenticated) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle className="text-lg">Sign in required to submit a report</CardTitle>
          <CardDescription>
            Authentication protects citizen privacy and links your submissions to your tracking portal.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/login">Sign In or Use Demo Citizen</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/citizen">Back to Citizen Portal</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setImageError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const validationMsg = validateImageFile({
      size: file.size,
      type: file.type,
      name: file.name,
    });
    if (validationMsg) {
      setImageError(validationMsg);
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(String(reader.result));
    reader.readAsDataURL(file);
  }

  function handleCaptureGps() {
    if (!navigator.geolocation) {
      setLocMessage("Browser geolocation is unavailable. Click the map or type an address.");
      return;
    }
    setLocLoading(true);
    setLocMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 100000) / 100000;
        const lng = Math.round(pos.coords.longitude * 100000) / 100000;
        setLatitude(lat);
        setLongitude(lng);
        if (!address.trim()) {
          setAddress(`GPS Location (${lat}, ${lng})`);
        }
        setLocMessage(`Captured device coordinates: ${lat}, ${lng}`);
        setLocLoading(false);
      },
      (err) => {
        setLocMessage(
          `Geolocation declined or unavailable (${err.message}). Click the map or enter address manually.`
        );
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleSubmit() {
    setSubmitError(null);
    setSubmitting(true);
    setProgressStage("Validating payload and uploading evidence...");

    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("address", address.trim());
      if (typeof latitude === "number") {
        formData.append("latitude", String(latitude));
      }
      if (typeof longitude === "number") {
        formData.append("longitude", String(longitude));
      }
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const stageTimer1 = setTimeout(() => {
        setProgressStage("Scanning nearby reports for spatial duplicates...");
      }, 650);
      const stageTimer2 = setTimeout(() => {
        setProgressStage("Running Gemini AI multimodal triage & severity engine...");
      }, 1300);

      const res = await fetch("/api/complaints", {
        method: "POST",
        body: formData,
      });

      clearTimeout(stageTimer1);
      clearTimeout(stageTimer2);

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? "Failed to submit complaint.");
        return;
      }

      setSubmittedResult(data);
      setStep(5);
    } catch {
      setSubmitError("Network error submitting complaint. Please retry.");
    } finally {
      setSubmitting(false);
      setProgressStage("");
    }
  }

  const canProceedStep2 = address.trim().length >= 3;
  const canProceedStep3 = title.trim().length >= 5 && description.trim().length >= 15;

  // Step 5/6: Confirmation & AI Assessment View
  if (submittedResult) {
    const { complaint, aiWarning } = submittedResult;
    const ai = complaint.ai_analysis;

    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Card className="border-[#b9f33d]/35 bg-[#111c17]">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#b9f33d]">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm font-semibold">
                  Complaint Registered Successfully
                </span>
              </div>
              <span className="font-mono text-sm font-bold text-[#f1f5f3] rounded-md border border-[#b9f33d]/40 bg-[#0d1512] px-3 py-1">
                {complaint.complaint_number}
              </span>
            </div>
            <CardDescription className="pt-1">
              Keep your tracking ID to monitor field inspection and department progress.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
              <AiStatusBadge aiStatus={complaint.ai_status} />
              <Badge variant="muted">
                Severity Estimate: {complaint.severity_score}/100
              </Badge>
            </div>

            {aiWarning && (
              <div className="rounded-md border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">AI Analysis Marked Pending</p>
                  <p className="mt-0.5 text-amber-200/80">{aiWarning}</p>
                </div>
              </div>
            )}

            {ai && (
              <div className="rounded-lg border border-[#24362e] bg-[#0d1412] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#b9f33d] flex items-center gap-1.5">
                    <BrainCircuit className="h-4 w-4" />
                    Triage Assessment ({ai.detected_issue})
                  </span>
                  <span className="text-[11px] font-mono text-[#98aba2]">
                    Confidence: {Math.round(ai.confidence * 100)}%
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                  <div>
                    <span className="text-[#7c9288]">Classified Category: </span>
                    <span className="text-[#f1f5f3] font-medium">
                      {ai.detected_category}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#7c9288]">Recommended Department: </span>
                    <span className="text-[#f1f5f3] font-medium">
                      {ai.recommended_department}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#c7d4cd]">{ai.explanation}</p>
                <p className="text-xs text-[#b9f33d]">
                  Recommended next action: {ai.recommended_action}
                </p>

                {ai.uncertainty_note && (
                  <p className="text-[11px] text-[#8ca097] border-t border-[#1e2d26] pt-2">
                    <ShieldAlert className="inline h-3 w-3 mr-1 text-amber-400" />
                    {ai.uncertainty_note}
                  </p>
                )}
              </div>
            )}

            {complaint.duplicates && complaint.duplicates.length > 0 && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <GitMerge className="h-4 w-4" />
                  Possible Related Reports Linked ({complaint.duplicates.length})
                </div>
                <p className="text-[11px] text-[#98aba2]">
                  Your report was saved normally and linked to nearby incidents for authority review:
                </p>
                {complaint.duplicates.map((d) => (
                  <div
                    key={d.id}
                    className="rounded border border-[#24362e] bg-[#0e1513] p-2 text-xs"
                  >
                    <span className="font-mono text-[#b9f33d]">
                      {d.related_complaint_number}
                    </span>{" "}
                    — {Math.round(d.similarity_score * 100)}% match ({d.reason})
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild>
                <Link href={`/citizen/complaints/${complaint.id}`}>
                  Track Full Status Timeline
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/citizen">View My Submissions</Link>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setSubmittedResult(null);
                  setStep(1);
                  setTitle("");
                  setDescription("");
                  setImageFile(null);
                  setImagePreview(null);
                }}
              >
                Submit Another Report
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#f1f5f3]">
          Submit a Civic Issue Report
        </h1>
        <p className="text-xs text-[#98aba2] mt-1">
          Complete the guided steps below. Your report is persisted immediately even if AI triage is delayed.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => s.id < step && setStep(s.id)}
              className={`flex items-center gap-2 rounded-lg border p-2.5 text-left transition-colors ${
                active
                  ? "border-[#b9f33d]/50 bg-[#15241d] text-[#b9f33d]"
                  : done
                    ? "border-[#2a3f36] bg-[#111916] text-[#f1f5f3] cursor-pointer"
                    : "border-[#1d2a24] bg-[#0d1412] text-[#6c7f76]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase">Step {s.id}</div>
                <div className="text-xs font-medium truncate">{s.title}</div>
              </div>
            </button>
          );
        })}
      </div>

      <Card>
        <CardContent className="pt-6 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#f1f5f3]">
                  Step 1: Upload Visual Evidence (Optional)
                </h2>
                <p className="text-xs text-[#98aba2] mt-0.5">
                  Photos help Gemini AI estimate issue type and severity. Supports JPEG, PNG, WebP up to 5 MB.
                </p>
              </div>

              <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#2f453b] bg-[#0d1412] p-6 text-center cursor-pointer hover:border-[#b9f33d]/50 transition-colors">
                <Upload className="h-7 w-7 text-[#b9f33d] mb-2" />
                <span className="text-xs font-medium text-[#f1f5f3]">
                  Click to choose a photograph
                </span>
                <span className="text-[11px] text-[#7c9288] mt-1">
                  Stored privately in Supabase Storage with owner/authority access
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {imageError && (
                <div className="rounded-md border border-red-500/35 bg-red-500/10 p-2.5 text-xs text-red-300">
                  {imageError}
                </div>
              )}

              {imagePreview && (
                <div className="space-y-2">
                  <div className="relative overflow-hidden rounded-lg border border-[#24362e] bg-[#090d0c]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt="Uploaded civic issue preview"
                      className="max-h-64 w-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#98aba2]">
                    <span>
                      {imageFile?.name} (
                      {Math.round((imageFile?.size ?? 0) / 1024)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                      }}
                      className="text-red-300 hover:underline cursor-pointer"
                    >
                      Remove photo
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button onClick={() => setStep(2)}>
                  Continue to Location
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#f1f5f3]">
                    Step 2: Capture Coordinates & Street Address
                  </h2>
                  <p className="text-xs text-[#98aba2] mt-0.5">
                    Use device GPS, click the map to pin the exact spot, or enter the address manually.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleCaptureGps}
                  disabled={locLoading}
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  {locLoading ? "Locating..." : "Capture GPS"}
                </Button>
              </div>

              {locMessage && (
                <p className="rounded-md border border-[#24362e] bg-[#0d1412] px-3 py-2 text-xs text-[#b9f33d]">
                  {locMessage}
                </p>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="address">Street Address or Nearest Intersection *</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Market St & 9th St, Civic Center"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Click Map to Pin Exact Coordinates (Optional)</Label>
                  {typeof latitude === "number" && typeof longitude === "number" && (
                    <span className="font-mono text-[11px] text-[#b9f33d]">
                      {latitude}, {longitude}
                    </span>
                  )}
                </div>
                <LocationPicker
                  latitude={latitude}
                  longitude={longitude}
                  onSelect={(lat, lng) => {
                    setLatitude(lat);
                    setLongitude(lng);
                    if (!address.trim()) {
                      setAddress(`Pinned intersection (${lat}, ${lng})`);
                    }
                  }}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ChevronLeft className="h-4 w-4" />
                  Back
                </Button>
                <Button
                  onClick={() => setStep(3)}
                  disabled={!canProceedStep2}
                >
                  Continue to Details
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#f1f5f3]">
                  Step 3: Classify & Describe the Problem
                </h2>
                <p className="text-xs text-[#98aba2] mt-0.5">
                  Describe what happened, visibility/safety hazards, and how long it has been present.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="category">Issue Category *</Label>
                <SelectNative
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CivicCategory)}
                >
                  {CIVIC_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </SelectNative>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="title">Short Issue Summary *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Deep pothole near transit stop causing cars to swerve"
                  minLength={5}
                  maxLength={140}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description">Detailed Description *</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe size, depth, proximity to crosswalks/schools, and immediate hazards..."
                  rows={4}
                  minLength={15}
                  required
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(2)}>
                  <ChevronLeft className="h-4 w-4" />
                  Back
                </Button>
                <Button
                  onClick={() => setStep(4)}
                  disabled={!canProceedStep3}
                >
                  Review & Submit
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#f1f5f3]">
                  Step 4: Review & Submit Signal
                </h2>
                <p className="text-xs text-[#98aba2] mt-0.5">
                  Confirm details before sending to CivicSignal AI triage and municipal operations.
                </p>
              </div>

              <div className="rounded-lg border border-[#24362e] bg-[#0d1412] p-4 space-y-2.5 text-xs">
                <div>
                  <span className="text-[#7c9288]">Category: </span>
                  <span className="text-[#b9f33d] font-medium">{category}</span>
                </div>
                <div>
                  <span className="text-[#7c9288]">Summary: </span>
                  <span className="text-[#f1f5f3] font-medium">{title}</span>
                </div>
                <div>
                  <span className="text-[#7c9288]">Location: </span>
                  <span className="text-[#f1f5f3]">{address}</span>
                  {typeof latitude === "number" && typeof longitude === "number" && (
                    <span className="ml-2 font-mono text-[#98aba2]">
                      ({latitude}, {longitude})
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-[#7c9288]">Description: </span>
                  <p className="mt-1 text-[#c7d4cd]">{description}</p>
                </div>
                <div>
                  <span className="text-[#7c9288]">Photo attached: </span>
                  <span className="text-[#f1f5f3]">
                    {imageFile ? imageFile.name : "None (text-only report)"}
                  </span>
                </div>
              </div>

              {submitting && (
                <div className="rounded-lg border border-[#b9f33d]/35 bg-[#13221b] p-3.5 flex items-center gap-3 text-xs text-[#b9f33d]">
                  <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  <span>{progressStage}</span>
                </div>
              )}

              {submitError && (
                <div className="rounded-md border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-300">
                  {submitError}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <Button
                  variant="outline"
                  onClick={() => setStep(3)}
                  disabled={submitting}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Edit Details
                </Button>
                <Button onClick={handleSubmit} disabled={submitting}>
                  {submitting ? "Processing Signal..." : "Submit Civic Report"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
