import { z } from "zod";
import {
  CIVIC_CATEGORIES,
  COMPLAINT_STATUSES,
  DUPLICATE_REVIEW_STATUSES,
  PRIORITY_LEVELS,
} from "@/types/civic";

export const createComplaintSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Please enter a clear issue title (at least 5 characters).")
    .max(140, "Title must be 140 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(15, "Please provide at least 15 characters describing the issue and impact.")
    .max(2500, "Description cannot exceed 2,500 characters."),
  category: z.enum(CIVIC_CATEGORIES),
  address: z
    .string()
    .trim()
    .min(3, "Please provide a street address, intersection, or landmark.")
    .max(250, "Address must be 250 characters or fewer."),
  latitude: z
    .number()
    .min(-90, "Latitude must be between -90 and 90.")
    .max(90, "Latitude must be between -90 and 90.")
    .nullable()
    .optional(),
  longitude: z
    .number()
    .min(-180, "Longitude must be between -180 and 180.")
    .max(180, "Longitude must be between -180 and 180.")
    .nullable()
    .optional(),
});

export const geminiAnalysisSchema = z.object({
  category: z.enum(CIVIC_CATEGORIES),
  issue: z.string().min(2).max(160),
  severity_score: z.number().int().min(0).max(100),
  priority: z.enum(PRIORITY_LEVELS),
  department: z.string().min(2).max(120),
  confidence: z.number().min(0).max(1),
  uncertainty_note: z.string().max(400).optional().default("Automated AI estimate; requires human verification."),
  explanation: z.string().min(5).max(600),
  recommended_action: z.string().min(5).max(400),
});

const uuidLikeSchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Invalid identifier format"
  );

export const updateComplaintSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  priority: z.enum(PRIORITY_LEVELS).optional(),
  severity_score: z.number().int().min(0).max(100).optional(),
  category: z.enum(CIVIC_CATEGORIES).optional(),
  department_id: uuidLikeSchema.optional().nullable(),
  assigned_to: uuidLikeSchema.optional().nullable(),
  notes: z.string().trim().max(1000).optional(),
  override_explanation: z.string().trim().max(600).optional(),
});

export const duplicateReviewSchema = z.object({
  review_status: z.enum(DUPLICATE_REVIEW_STATUSES),
});

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function validateImageFile(file: { size: number; type: string; name: string }): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return "Only JPEG, PNG, and WebP images are supported.";
  }
  if (file.size <= 0) {
    return "Uploaded image file is empty.";
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return "Image file exceeds the 5 MB limit.";
  }
  return null;
}

export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;
export type GeminiAnalysisPayload = z.infer<typeof geminiAnalysisSchema>;
export type UpdateComplaintInput = z.infer<typeof updateComplaintSchema>;
