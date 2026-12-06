import type {
  CivicCategory,
  PriorityLevel,
  SeverityFactorBreakdown,
} from "@/types/civic";

export const SEVERITY_DISCLAIMER =
  "Severity scores are preliminary AI/rule-based triage estimates—not verified safety inspections or engineering certifications.";

const CATEGORY_BASE_SCORES: Record<CivicCategory, number> = {
  "Public safety": 72,
  "Water supply and leakage": 66,
  "Drainage and sewage": 60,
  "Roads and potholes": 58,
  "Streetlights and electricity": 56,
  "Waste management": 48,
  "Public infrastructure": 46,
  "Other civic issues": 40,
};

const CATEGORY_DEFAULT_DEPARTMENT: Record<CivicCategory, string> = {
  "Roads and potholes": "Road Maintenance",
  "Waste management": "Solid Waste Management",
  "Water supply and leakage": "Water Supply & Mains",
  "Drainage and sewage": "Stormwater & Sewage",
  "Streetlights and electricity": "Street Lighting & Power",
  "Public infrastructure": "Public Infrastructure",
  "Public safety": "Public Safety & Traffic",
  "Other civic issues": "General Civic Services",
};

const SAFETY_RISK_PATTERNS: Array<{ pattern: RegExp; weight: number; label: string }> = [
  { pattern: /\b(exposed\s+wire|live\s+wire|electrocution|sparks|downed\s+line)\b/i, weight: 22, label: "Electrical shock/fire hazard keywords" },
  { pattern: /\b(collapse|sinkhole|caved?\s+in|open\s+manhole|uncovered\s+trench)\b/i, weight: 20, label: "Structural collapse or open excavation hazard" },
  { pattern: /\b(burst|gushing|flooding|main\s+break|sewage\s+overflow)\b/i, weight: 16, label: "Active flooding or pressurized utility rupture" },
  { pattern: /\b(collision|swerv|accident|injured|crash|blind\s+spot|blocking\s+lane)\b/i, weight: 14, label: "Active traffic/collision hazard" },
  { pattern: /\b(broken\s+glass|sharp|rodent|toxic|hazard|danger)\b/i, weight: 10, label: "Physical or sanitation hazard indicators" },
];

const LOCATION_CONTEXT_PATTERNS: Array<{ pattern: RegExp; weight: number; label: string }> = [
  { pattern: /\b(school|elementary|kindergarten|playground|daycare)\b/i, weight: 12, label: "School / child pedestrian zone" },
  { pattern: /\b(hospital|clinic|emergency|fire\s+station|ambulance)\b/i, weight: 12, label: "Emergency / healthcare access corridor" },
  { pattern: /\b(crosswalk|intersection|bus\s+lane|transit|station|bridge|highway|ramp)\b/i, weight: 8, label: "High-density transit or pedestrian intersection" },
];

export function scoreToPriority(score: number): PriorityLevel {
  if (score >= 85) return "Critical";
  if (score >= 65) return "High";
  if (score >= 40) return "Medium";
  return "Low";
}

export function getDefaultDepartmentForCategory(category: CivicCategory): string {
  return CATEGORY_DEFAULT_DEPARTMENT[category] ?? "General Civic Services";
}

export interface ComputeSeverityInput {
  category: CivicCategory;
  title: string;
  description: string;
  address: string;
  aiBaseScore?: number | null;
  relatedReportCount?: number;
  createdAt?: string;
}

export interface ComputeSeverityResult {
  score: number;
  priority: PriorityLevel;
  breakdown: SeverityFactorBreakdown;
  recommendedAction: string;
}

export function computeExplainableSeverity(
  input: ComputeSeverityInput
): ComputeSeverityResult {
  const combinedText = `${input.title} ${input.description} ${input.address}`;
  const reasoning: string[] = [];

  const baseScore =
    typeof input.aiBaseScore === "number"
      ? input.aiBaseScore
      : CATEGORY_BASE_SCORES[input.category] ?? 45;

  if (typeof input.aiBaseScore === "number") {
    reasoning.push(`AI visual/text baseline estimate: ${baseScore}/100.`);
  } else {
    reasoning.push(
      `Category baseline for "${input.category}" (AI pending): ${baseScore}/100.`
    );
  }

  let safetyAdjustment = 0;
  for (const rule of SAFETY_RISK_PATTERNS) {
    if (rule.pattern.test(combinedText)) {
      safetyAdjustment = Math.min(24, safetyAdjustment + rule.weight);
      reasoning.push(`+${rule.weight} safety factor: ${rule.label}.`);
    }
  }

  // If AI already produced a very high base score, dampen duplicate safety keyword boost so we don't trivially saturate every report
  if (typeof input.aiBaseScore === "number" && input.aiBaseScore >= 80) {
    safetyAdjustment = Math.round(safetyAdjustment * 0.35);
  }

  let locationAdjustment = 0;
  for (const loc of LOCATION_CONTEXT_PATTERNS) {
    if (loc.pattern.test(combinedText)) {
      locationAdjustment = Math.min(14, locationAdjustment + loc.weight);
      reasoning.push(`+${loc.weight} location context: ${loc.label}.`);
    }
  }

  const relatedCount = Math.max(0, input.relatedReportCount ?? 0);
  const clusterAdjustment = Math.min(12, relatedCount * 4);
  if (clusterAdjustment > 0) {
    reasoning.push(
      `+${clusterAdjustment} cluster density boost (${relatedCount} nearby related report${relatedCount === 1 ? "" : "s"}).`
    );
  }

  let ageAdjustment = 0;
  if (input.createdAt) {
    const hoursOld = Math.max(
      0,
      (Date.now() - new Date(input.createdAt).getTime()) / 3_600_000
    );
    if (hoursOld >= 72) {
      ageAdjustment = 8;
      reasoning.push("+8 age escalation: open for more than 72 hours.");
    } else if (hoursOld >= 24) {
      ageAdjustment = 4;
      reasoning.push("+4 age escalation: open for more than 24 hours.");
    }
  }

  const rawScore =
    baseScore +
    safetyAdjustment +
    locationAdjustment +
    clusterAdjustment +
    ageAdjustment;
  const finalScore = Math.max(5, Math.min(100, Math.round(rawScore)));
  const priority = scoreToPriority(finalScore);

  const recommendedAction =
    priority === "Critical"
      ? `Immediate field dispatch and hazard perimeter check by ${getDefaultDepartmentForCategory(input.category)}.`
      : priority === "High"
        ? `Prioritize field inspection within 12–24 hours via ${getDefaultDepartmentForCategory(input.category)}.`
        : priority === "Medium"
          ? `Schedule standard work-order inspection with ${getDefaultDepartmentForCategory(input.category)}.`
          : `Log in routine maintenance queue for ${getDefaultDepartmentForCategory(input.category)}.`;

  return {
    score: finalScore,
    priority,
    breakdown: {
      base_ai_score: typeof input.aiBaseScore === "number" ? input.aiBaseScore : null,
      safety_risk_adjustment: safetyAdjustment,
      cluster_density_adjustment: clusterAdjustment,
      location_context_adjustment: locationAdjustment,
      age_escalation_adjustment: ageAdjustment,
      final_score: finalScore,
      reasoning,
      disclaimer: SEVERITY_DISCLAIMER,
    },
    recommendedAction,
  };
}
