import { haversineDistanceMeters } from "@/lib/utils/geo";
import type { CivicCategory, ComplaintRecord } from "@/types/civic";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "near", "street", "road",
  "ave", "avenue", "blvd", "there", "have", "been", "into", "onto", "around",
  "very", "much", "some", "area", "issue", "problem", "report", "please", "fix",
]);

function tokenize(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  return new Set(tokens);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): { score: number; shared: string[] } {
  if (a.size === 0 || b.size === 0) return { score: 0, shared: [] };
  const shared: string[] = [];
  for (const token of a) {
    if (b.has(token)) shared.push(token);
  }
  const unionSize = a.size + b.size - shared.length;
  return {
    score: unionSize === 0 ? 0 : shared.length / unionSize,
    shared,
  };
}

const RELATED_CATEGORY_GROUPS: CivicCategory[][] = [
  ["Roads and potholes", "Public safety", "Public infrastructure"],
  ["Water supply and leakage", "Drainage and sewage"],
  ["Streetlights and electricity", "Public safety"],
];

function categoryCompatibility(a: CivicCategory, b: CivicCategory): number {
  if (a === b) return 1.0;
  for (const group of RELATED_CATEGORY_GROUPS) {
    if (group.includes(a) && group.includes(b)) return 0.5;
  }
  return 0.0;
}

export interface DuplicateCandidate {
  related_complaint_id: string;
  related_complaint_number: string;
  similarity_score: number;
  distance_meters: number | null;
  reason: string;
}

export function detectPotentialDuplicates(
  target: {
    id?: string;
    title: string;
    description: string;
    category: CivicCategory;
    address: string;
    latitude: number | null;
    longitude: number | null;
    created_at?: string;
  },
  existingComplaints: ComplaintRecord[]
): DuplicateCandidate[] {
  const targetTokens = tokenize(
    `${target.title} ${target.description} ${target.address}`
  );
  const targetTime = target.created_at
    ? new Date(target.created_at).getTime()
    : Date.now();

  const candidates: DuplicateCandidate[] = [];

  for (const existing of existingComplaints) {
    if (target.id && existing.id === target.id) continue;
    if (existing.status === "rejected") continue;

    let distanceMeters: number | null = null;
    let geoScore = 0;

    if (
      typeof target.latitude === "number" &&
      typeof target.longitude === "number" &&
      typeof existing.latitude === "number" &&
      typeof existing.longitude === "number"
    ) {
      distanceMeters = haversineDistanceMeters(
        target.latitude,
        target.longitude,
        existing.latitude,
        existing.longitude
      );

      if (distanceMeters <= 75) geoScore = 1.0;
      else if (distanceMeters <= 200) geoScore = 0.82;
      else if (distanceMeters <= 450) geoScore = 0.55;
      else if (distanceMeters <= 900) geoScore = 0.25;
      else continue; // Too far geographically to be same incident
    }

    const catScore = categoryCompatibility(target.category, existing.category);
    const existingTokens = tokenize(
      `${existing.title} ${existing.description} ${existing.address}`
    );
    const { score: textScore, shared } = jaccardSimilarity(
      targetTokens,
      existingTokens
    );

    const hoursDiff = Math.abs(
      targetTime - new Date(existing.created_at).getTime()
    ) / 3_600_000;
    let timeScore = 0.2;
    if (hoursDiff <= 12) timeScore = 1.0;
    else if (hoursDiff <= 48) timeScore = 0.8;
    else if (hoursDiff <= 168) timeScore = 0.55;

    // Weighted composite similarity
    const composite =
      distanceMeters !== null
        ? 0.45 * geoScore + 0.25 * catScore + 0.2 * textScore + 0.1 * timeScore
        : 0.35 * catScore + 0.5 * textScore + 0.15 * timeScore;

    const roundedScore = Math.round(composite * 100) / 100;

    // Require strong overall similarity
    const threshold = distanceMeters !== null ? 0.55 : 0.62;
    if (roundedScore < threshold) continue;

    const reasons: string[] = [];
    if (distanceMeters !== null) {
      reasons.push(`${distanceMeters}m geographic proximity`);
    }
    if (catScore === 1) {
      reasons.push(`matching category (${existing.category})`);
    } else if (catScore > 0) {
      reasons.push(`related category (${existing.category})`);
    }
    if (hoursDiff <= 48) {
      reasons.push(`reported within ${Math.max(1, Math.round(hoursDiff))}h`);
    }
    if (shared.length > 0) {
      reasons.push(`shared terms: ${shared.slice(0, 5).join(", ")}`);
    }

    candidates.push({
      related_complaint_id: existing.id,
      related_complaint_number: existing.complaint_number,
      similarity_score: roundedScore,
      distance_meters: distanceMeters,
      reason: reasons.join(", ") + ".",
    });
  }

  return candidates
    .sort((a, b) => b.similarity_score - a.similarity_score)
    .slice(0, 5);
}
