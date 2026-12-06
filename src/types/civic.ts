export const CIVIC_CATEGORIES = [
  "Roads and potholes",
  "Waste management",
  "Water supply and leakage",
  "Drainage and sewage",
  "Streetlights and electricity",
  "Public infrastructure",
  "Public safety",
  "Other civic issues",
] as const;

export type CivicCategory = (typeof CIVIC_CATEGORIES)[number];

export const COMPLAINT_STATUSES = [
  "submitted",
  "under_review",
  "assigned",
  "in_progress",
  "resolved",
  "rejected",
] as const;

export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const PRIORITY_LEVELS = ["Critical", "High", "Medium", "Low"] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const USER_ROLES = ["citizen", "administrator", "department_officer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const AI_STATUSES = ["completed", "pending", "failed"] as const;
export type AiStatus = (typeof AI_STATUSES)[number];

export const DUPLICATE_REVIEW_STATUSES = [
  "pending",
  "confirmed_duplicate",
  "dismissed",
] as const;
export type DuplicateReviewStatus = (typeof DUPLICATE_REVIEW_STATUSES)[number];

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department_id?: string | null;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  slug: string;
  description: string;
  sla_hours: number;
  created_at: string;
}

export interface ComplaintMedia {
  id: string;
  complaint_id: string;
  storage_path: string;
  media_type: string;
  file_size_bytes?: number | null;
  signed_url?: string | null;
  created_at: string;
}

export interface SeverityFactorBreakdown {
  base_ai_score: number | null;
  safety_risk_adjustment: number;
  cluster_density_adjustment: number;
  location_context_adjustment: number;
  age_escalation_adjustment: number;
  final_score: number;
  reasoning: string[];
  disclaimer: string;
}

export interface AiAnalysis {
  id: string;
  complaint_id: string;
  detected_category: CivicCategory;
  detected_issue: string;
  severity_score: number;
  priority: PriorityLevel;
  recommended_department: string;
  confidence: number;
  uncertainty_note: string | null;
  explanation: string;
  recommended_action: string;
  severity_breakdown?: SeverityFactorBreakdown | null;
  model_name?: string | null;
  is_manual_override: boolean;
  raw_response?: Record<string, unknown> | null;
  created_at: string;
}

export interface ComplaintAssignment {
  id: string;
  complaint_id: string;
  department_id: string;
  department_name?: string;
  assigned_to?: string | null;
  assigned_to_name?: string | null;
  assigned_by?: string | null;
  notes?: string | null;
  assigned_at: string;
}

export interface DuplicateLink {
  id: string;
  complaint_id: string;
  related_complaint_id: string;
  related_complaint_number?: string;
  related_complaint_title?: string;
  related_complaint_status?: ComplaintStatus;
  similarity_score: number;
  distance_meters: number | null;
  reason: string;
  review_status: DuplicateReviewStatus;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

export interface StatusHistoryEntry {
  id: string;
  complaint_id: string;
  previous_status: ComplaintStatus | null;
  new_status: ComplaintStatus;
  changed_by?: string | null;
  changed_by_name?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface CivicNotification {
  id: string;
  user_id: string;
  complaint_id: string | null;
  message: string;
  read_at: string | null;
  created_at: string;
}

export interface ComplaintRecord {
  id: string;
  complaint_number: string;
  user_id: string | null;
  reporter_name?: string | null;
  title: string;
  description: string;
  category: CivicCategory;
  status: ComplaintStatus;
  priority: PriorityLevel;
  severity_score: number;
  ai_status: AiStatus;
  latitude: number | null;
  longitude: number | null;
  address: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  media?: ComplaintMedia[];
  ai_analysis?: AiAnalysis | null;
  assignment?: ComplaintAssignment | null;
  duplicates?: DuplicateLink[];
  status_history?: StatusHistoryEntry[];
}

export interface DashboardSummary {
  total_complaints: number;
  open_complaints: number;
  critical_complaints: number;
  resolved_complaints: number;
  avg_resolution_hours: number | null;
  pending_duplicates: number;
  pending_ai_analyses: number;
  category_breakdown: Array<{ category: string; count: number }>;
  priority_breakdown: Array<{ priority: PriorityLevel; count: number }>;
  status_breakdown: Array<{ status: ComplaintStatus; count: number }>;
  daily_trend: Array<{ date: string; submitted: number; resolved: number }>;
  department_performance: Array<{
    department: string;
    assigned: number;
    resolved: number;
    avg_severity: number;
  }>;
  hotspots: Array<{
    area: string;
    count: number;
    avg_severity: number;
    latitude: number;
    longitude: number;
  }>;
  city_intelligence_summary: {
    headline: string;
    emerging_clusters: string[];
    recommendations: string[];
    disclaimer: string;
  };
  data_source: "supabase" | "local_demo";
}
