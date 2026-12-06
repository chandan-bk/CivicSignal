import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  AiAnalysis,
  CivicNotification,
  ComplaintAssignment,
  ComplaintMedia,
  ComplaintRecord,
  Department,
  DuplicateLink,
  StatusHistoryEntry,
  UserProfile,
} from "@/types/civic";

const DEMO_DB_PATH = path.join(process.cwd(), ".civicsignal-demo-db.json");
export const DEMO_UPLOADS_DIR = path.join(process.cwd(), ".civicsignal-demo-uploads");

export interface DemoDatabase {
  seq: number;
  profiles: UserProfile[];
  departments: Department[];
  complaints: ComplaintRecord[];
  media: ComplaintMedia[];
  ai_analyses: AiAnalysis[];
  assignments: ComplaintAssignment[];
  duplicate_links: DuplicateLink[];
  status_history: StatusHistoryEntry[];
  notifications: CivicNotification[];
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3_600_000).toISOString();
}

function createInitialDemoDb(): DemoDatabase {
  const departments: Department[] = [
    {
      id: "11111111-1111-1111-1111-111111111101",
      name: "Road Maintenance",
      slug: "road-maintenance",
      description:
        "Potholes, asphalt resurfacing, sidewalk repairs, and roadway structural hazards.",
      sla_hours: 24,
      created_at: hoursAgo(720),
    },
    {
      id: "11111111-1111-1111-1111-111111111102",
      name: "Solid Waste Management",
      slug: "solid-waste-management",
      description:
        "Illegal dumping, overflowing public bins, missed collection, and street sweeping.",
      sla_hours: 18,
      created_at: hoursAgo(720),
    },
    {
      id: "11111111-1111-1111-1111-111111111103",
      name: "Water Supply & Mains",
      slug: "water-supply-mains",
      description:
        "Burst water mains, hydrant leaks, contamination reports, and pressure failures.",
      sla_hours: 12,
      created_at: hoursAgo(720),
    },
    {
      id: "11111111-1111-1111-1111-111111111104",
      name: "Stormwater & Sewage",
      slug: "stormwater-sewage",
      description:
        "Blocked storm drains, manhole overflows, standing floodwater, and sewer backups.",
      sla_hours: 16,
      created_at: hoursAgo(720),
    },
    {
      id: "11111111-1111-1111-1111-111111111105",
      name: "Street Lighting & Power",
      slug: "street-lighting-power",
      description:
        "Dark corridors, damaged light poles, exposed junction boxes, and signal outages.",
      sla_hours: 24,
      created_at: hoursAgo(720),
    },
    {
      id: "11111111-1111-1111-1111-111111111106",
      name: "Public Infrastructure",
      slug: "public-infrastructure",
      description:
        "Damaged bus shelters, bridges, parks, signage, and municipal buildings.",
      sla_hours: 72,
      created_at: hoursAgo(720),
    },
    {
      id: "11111111-1111-1111-1111-111111111107",
      name: "Public Safety & Traffic",
      slug: "public-safety-traffic",
      description:
        "Downed power lines, open excavations, blind-spot hazards, and urgent roadway obstructions.",
      sla_hours: 6,
      created_at: hoursAgo(720),
    },
    {
      id: "11111111-1111-1111-1111-111111111108",
      name: "General Civic Services",
      slug: "general-civic-services",
      description:
        "Cross-departmental civic requests and unclassified municipal issues.",
      sla_hours: 48,
      created_at: hoursAgo(720),
    },
  ];

  const profiles: UserProfile[] = [
    {
      id: "00000000-0000-0000-0000-000000000001",
      full_name: "Maya Lin (Demo Citizen)",
      email: "citizen@civicsignal.local",
      role: "citizen",
      department_id: null,
      created_at: hoursAgo(500),
    },
    {
      id: "00000000-0000-0000-0000-000000000002",
      full_name: "Elena Rostova (City Ops Admin)",
      email: "admin@civicsignal.local",
      role: "administrator",
      department_id: null,
      created_at: hoursAgo(500),
    },
    {
      id: "00000000-0000-0000-0000-000000000003",
      full_name: "Marcus Vance (Road Ops Officer)",
      email: "officer@civicsignal.local",
      role: "department_officer",
      department_id: "11111111-1111-1111-1111-111111111101",
      created_at: hoursAgo(500),
    },
  ];

  const complaints: ComplaintRecord[] = [
    {
      id: "22222222-2222-2222-2222-222222222001",
      complaint_number: "CS-2026-0901",
      user_id: profiles[0].id,
      title: "Deep pothole across northbound bus lane",
      description:
        "Large crater approximately 1.2 meters wide and 18 cm deep right before the crosswalk. Buses and cyclists are swerving into oncoming traffic.",
      category: "Roads and potholes",
      status: "assigned",
      priority: "Critical",
      severity_score: 91,
      ai_status: "completed",
      latitude: 37.7749,
      longitude: -122.4194,
      address: "Market St & 9th St, Civic Center",
      is_demo: true,
      created_at: hoursAgo(6),
      updated_at: hoursAgo(4),
    },
    {
      id: "22222222-2222-2222-2222-222222222002",
      complaint_number: "CS-2026-0902",
      user_id: profiles[0].id,
      title: "Repeated crater near Market & 9th intersection",
      description:
        "Another vehicle damaged its front tire in the deep pothole outside the transit stop on Market near 9th Street.",
      category: "Roads and potholes",
      status: "under_review",
      priority: "High",
      severity_score: 84,
      ai_status: "completed",
      latitude: 37.7751,
      longitude: -122.4191,
      address: "1245 Market St (near 9th St)",
      is_demo: true,
      created_at: hoursAgo(2),
      updated_at: hoursAgo(2),
    },
    {
      id: "22222222-2222-2222-2222-222222222003",
      complaint_number: "CS-2026-0903",
      user_id: profiles[0].id,
      title: "Pressurized water main leak flooding curb lane",
      description:
        "Clean water gushing steadily from a cracked curb valve box, pooling across the bike lane and slicking the pavement.",
      category: "Water supply and leakage",
      status: "in_progress",
      priority: "Critical",
      severity_score: 93,
      ai_status: "completed",
      latitude: 37.7815,
      longitude: -122.4112,
      address: "Geary St & Larkin St, Tenderloin",
      is_demo: true,
      created_at: hoursAgo(9),
      updated_at: hoursAgo(1),
    },
    {
      id: "22222222-2222-2222-2222-222222222004",
      complaint_number: "CS-2026-0904",
      user_id: profiles[0].id,
      title: "Overflowing commercial waste dumpsters blocking alley",
      description:
        "Three unemptied bins and loose bagged trash piled 4 feet onto the pedestrian walkway for three days, attracting rodents.",
      category: "Waste management",
      status: "submitted",
      priority: "High",
      severity_score: 76,
      ai_status: "completed",
      latitude: 37.7648,
      longitude: -122.4218,
      address: "16th St & Valencia St, Mission",
      is_demo: true,
      created_at: hoursAgo(14),
      updated_at: hoursAgo(14),
    },
    {
      id: "22222222-2222-2222-2222-222222222005",
      complaint_number: "CS-2026-0905",
      user_id: profiles[0].id,
      title: "Five consecutive streetlights out along school corridor",
      description:
        "Entire block next to the elementary school pedestrian crossing is pitch black after 6 PM due to a tripped feeder.",
      category: "Streetlights and electricity",
      status: "assigned",
      priority: "High",
      severity_score: 82,
      ai_status: "completed",
      latitude: 37.7694,
      longitude: -122.4481,
      address: "Haight St & Stanyan St",
      is_demo: true,
      created_at: hoursAgo(28),
      updated_at: hoursAgo(12),
    },
    {
      id: "22222222-2222-2222-2222-222222222006",
      complaint_number: "CS-2026-0906",
      user_id: profiles[0].id,
      title: "Clogged storm drain causing intersection ponding",
      description:
        "Debris and sediment completely sealed the catch basin grate. Standing water extends 8 meters into the right turn lane.",
      category: "Drainage and sewage",
      status: "resolved",
      priority: "Medium",
      severity_score: 63,
      ai_status: "completed",
      latitude: 37.7897,
      longitude: -122.4014,
      address: "Montgomery St & Columbus Ave",
      is_demo: true,
      created_at: hoursAgo(96),
      updated_at: hoursAgo(18),
    },
    {
      id: "22222222-2222-2222-2222-222222222007",
      complaint_number: "CS-2026-0907",
      user_id: profiles[0].id,
      title: "Exposed utility trench without reflective barriers",
      description:
        "Utility crew left a 1.5m excavation partially uncovered near the sidewalk ramp with knocked-over cones.",
      category: "Public safety",
      status: "under_review",
      priority: "Critical",
      severity_score: 95,
      ai_status: "completed",
      latitude: 37.7786,
      longitude: -122.3958,
      address: "4th St & Townsend St, SoMa",
      is_demo: true,
      created_at: hoursAgo(3),
      updated_at: hoursAgo(2),
    },
    {
      id: "22222222-2222-2222-2222-222222222008",
      complaint_number: "CS-2026-0908",
      user_id: profiles[0].id,
      title: "Shattered transit shelter glass panel",
      description:
        "Tempered glass panel on the eastbound bus shelter is cracked and shedding fragments onto the waiting bench.",
      category: "Public infrastructure",
      status: "resolved",
      priority: "Medium",
      severity_score: 58,
      ai_status: "completed",
      latitude: 37.7852,
      longitude: -122.4328,
      address: "Fillmore St & Sutter St",
      is_demo: true,
      created_at: hoursAgo(144),
      updated_at: hoursAgo(48),
    },
  ];

  const ai_analyses: AiAnalysis[] = [
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222001",
      detected_category: "Roads and potholes",
      detected_issue: "Severe arterial lane pothole",
      severity_score: 91,
      priority: "Critical",
      recommended_department: "Road Maintenance",
      confidence: 0.94,
      uncertainty_note:
        "Estimated from citizen report; physical depth requires field measurement.",
      explanation:
        "Deep pavement failure in an active transit lane forces sudden swerving near a crosswalk, creating acute collision risk.",
      recommended_action:
        "Dispatch emergency cold-patch crew and install temporary warning cones within 6 hours.",
      model_name: "demo-seed-v1",
      is_manual_override: false,
      created_at: hoursAgo(6),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222002",
      detected_category: "Roads and potholes",
      detected_issue: "Arterial lane pothole (possible duplicate)",
      severity_score: 84,
      priority: "High",
      recommended_department: "Road Maintenance",
      confidence: 0.89,
      uncertainty_note:
        "High spatial proximity to CS-2026-0901 suggests same underlying road defect.",
      explanation:
        "Tire damage reported in immediate vicinity of existing Market & 9th pothole cluster.",
      recommended_action:
        "Link with CS-2026-0901 and prioritize single consolidated repair crew.",
      model_name: "demo-seed-v1",
      is_manual_override: false,
      created_at: hoursAgo(2),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222003",
      detected_category: "Water supply and leakage",
      detected_issue: "Active pressurized main leak",
      severity_score: 93,
      priority: "Critical",
      recommended_department: "Water Supply & Mains",
      confidence: 0.91,
      uncertainty_note:
        "Subsurface valve source cannot be confirmed until pressure isolation check.",
      explanation:
        "Continuous high-volume water discharge indicates pressurized distribution failure and undermines pavement sub-base.",
      recommended_action:
        "Dispatch Water Mains isolation unit and inspect valve chamber immediately.",
      model_name: "demo-seed-v1",
      is_manual_override: false,
      created_at: hoursAgo(9),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222004",
      detected_category: "Waste management",
      detected_issue: "Multi-day waste accumulation",
      severity_score: 76,
      priority: "High",
      recommended_department: "Solid Waste Management",
      confidence: 0.88,
      uncertainty_note:
        "Sanitation hazard estimate based on description of multi-day overflow.",
      explanation:
        "Sidewalk obstruction and vector attraction create public health and accessibility concerns.",
      recommended_action:
        "Schedule priority sanitation pickup and issue commercial bin compliance notice.",
      model_name: "demo-seed-v1",
      is_manual_override: false,
      created_at: hoursAgo(14),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222005",
      detected_category: "Streetlights and electricity",
      detected_issue: "Corridor streetlight circuit outage",
      severity_score: 82,
      priority: "High",
      recommended_department: "Street Lighting & Power",
      confidence: 0.9,
      uncertainty_note:
        "Electrical root cause (feeder vs fixture) requires bucket truck diagnostics.",
      explanation:
        "Multi-fixture outage adjacent to school crossing significantly elevates nighttime pedestrian vulnerability.",
      recommended_action:
        "Assign electrical crew to inspect circuit breaker and photo-control relay.",
      model_name: "demo-seed-v1",
      is_manual_override: false,
      created_at: hoursAgo(28),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222006",
      detected_category: "Drainage and sewage",
      detected_issue: "Blocked stormwater catch basin",
      severity_score: 63,
      priority: "Medium",
      recommended_department: "Stormwater & Sewage",
      confidence: 0.85,
      uncertainty_note:
        "Moderate flood risk assuming dry forecast; escalates under rain.",
      explanation:
        "Surface ponding encroaches into turn lane and increases hydroplaning risk.",
      recommended_action:
        "Clear catch basin grate and flush lateral storm line.",
      model_name: "demo-seed-v1",
      is_manual_override: false,
      created_at: hoursAgo(96),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222007",
      detected_category: "Public safety",
      detected_issue: "Unsecured pedestrian trench hazard",
      severity_score: 95,
      priority: "Critical",
      recommended_department: "Public Safety & Traffic",
      confidence: 0.93,
      uncertainty_note:
        "Immediate visual barricade inspection recommended.",
      explanation:
        "Unprotected excavation adjacent to ADA curb ramp poses severe fall and vehicle entrapment risk.",
      recommended_action:
        "Deploy immediate traffic safety officer to secure perimeter and cite contractor.",
      model_name: "demo-seed-v1",
      is_manual_override: false,
      created_at: hoursAgo(3),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222008",
      detected_category: "Public infrastructure",
      detected_issue: "Damaged transit shelter glazing",
      severity_score: 58,
      priority: "Medium",
      recommended_department: "Public Infrastructure",
      confidence: 0.86,
      uncertainty_note: "Glass integrity verified during field sweep.",
      explanation:
        "Broken safety glass near seating area presents laceration hazard to commuters.",
      recommended_action: "Sweep debris and replace tempered glass panel.",
      model_name: "demo-seed-v1",
      is_manual_override: false,
      created_at: hoursAgo(144),
    },
  ];

  const assignments: ComplaintAssignment[] = [
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222001",
      department_id: departments[0].id,
      notes: "Emergency asphalt crew dispatched",
      assigned_at: hoursAgo(4),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222003",
      department_id: departments[2].id,
      notes: "Valve isolation team en route",
      assigned_at: hoursAgo(7),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222005",
      department_id: departments[4].id,
      notes: "Assigned to night electrical maintenance",
      assigned_at: hoursAgo(12),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222006",
      department_id: departments[3].id,
      notes: "Vactor truck cleared basin",
      assigned_at: hoursAgo(72),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222008",
      department_id: departments[5].id,
      notes: "Glazing crew completed replacement",
      assigned_at: hoursAgo(96),
    },
  ];

  const duplicate_links: DuplicateLink[] = [
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222002",
      related_complaint_id: "22222222-2222-2222-2222-222222222001",
      similarity_score: 0.89,
      distance_meters: 34.5,
      reason:
        "34.5m geographic proximity, matching category (Roads and potholes), reported within 4h, shared terms: pothole, market, 9th.",
      review_status: "pending",
      created_at: hoursAgo(2),
    },
  ];

  const status_history: StatusHistoryEntry[] = [
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222001",
      previous_status: null,
      new_status: "submitted",
      notes: "Initial citizen report received (Sample Data)",
      created_at: hoursAgo(6),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222001",
      previous_status: "submitted",
      new_status: "assigned",
      notes: "Assigned to Road Maintenance due to Critical score 91",
      created_at: hoursAgo(4),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222002",
      previous_status: null,
      new_status: "submitted",
      notes: "Initial citizen report received (Sample Data)",
      created_at: hoursAgo(2),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222002",
      previous_status: "submitted",
      new_status: "under_review",
      notes: "Flagged as spatial duplicate candidate with CS-2026-0901",
      created_at: hoursAgo(2),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222003",
      previous_status: null,
      new_status: "submitted",
      notes: "Initial citizen report received (Sample Data)",
      created_at: hoursAgo(9),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222003",
      previous_status: "submitted",
      new_status: "in_progress",
      notes: "Water Supply & Mains isolation unit on site",
      created_at: hoursAgo(1),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222004",
      previous_status: null,
      new_status: "submitted",
      notes: "Initial citizen report received (Sample Data)",
      created_at: hoursAgo(14),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222005",
      previous_status: null,
      new_status: "submitted",
      notes: "Initial citizen report received (Sample Data)",
      created_at: hoursAgo(28),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222005",
      previous_status: "submitted",
      new_status: "assigned",
      notes: "Routed to Street Lighting & Power night crew",
      created_at: hoursAgo(12),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222007",
      previous_status: null,
      new_status: "submitted",
      notes: "Initial citizen report received (Sample Data)",
      created_at: hoursAgo(3),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222007",
      previous_status: "submitted",
      new_status: "under_review",
      notes: "Escalated to Public Safety & Traffic for barricade check",
      created_at: hoursAgo(2),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222006",
      previous_status: null,
      new_status: "submitted",
      notes: "Initial citizen report received (Sample Data)",
      created_at: hoursAgo(96),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222006",
      previous_status: "submitted",
      new_status: "resolved",
      notes: "Catch basin cleared and drainage flow verified",
      created_at: hoursAgo(18),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222008",
      previous_status: null,
      new_status: "submitted",
      notes: "Initial citizen report received (Sample Data)",
      created_at: hoursAgo(144),
    },
    {
      id: crypto.randomUUID(),
      complaint_id: "22222222-2222-2222-2222-222222222008",
      previous_status: "submitted",
      new_status: "resolved",
      notes: "Shelter glass panel replaced and area swept",
      created_at: hoursAgo(48),
    },
  ];

  const notifications: CivicNotification[] = [
    {
      id: crypto.randomUUID(),
      user_id: profiles[0].id,
      complaint_id: "22222222-2222-2222-2222-222222222001",
      message:
        "CS-2026-0901 has been assigned to Road Maintenance for priority dispatch.",
      read_at: null,
      created_at: hoursAgo(4),
    },
  ];

  return {
    seq: 1001,
    profiles,
    departments,
    complaints,
    media: [],
    ai_analyses,
    assignments,
    duplicate_links,
    status_history,
    notifications,
  };
}

export function readDemoDb(): DemoDatabase {
  try {
    if (!fs.existsSync(DEMO_DB_PATH)) {
      const initial = createInitialDemoDb();
      fs.writeFileSync(DEMO_DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
    const raw = fs.readFileSync(DEMO_DB_PATH, "utf-8");
    return JSON.parse(raw) as DemoDatabase;
  } catch {
    return createInitialDemoDb();
  }
}

export function writeDemoDb(db: DemoDatabase): void {
  fs.writeFileSync(DEMO_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

export function saveDemoUpload(
  complaintId: string,
  filename: string,
  buffer: Buffer
): string {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const targetDir = path.join(DEMO_UPLOADS_DIR, complaintId);
  fs.mkdirSync(targetDir, { recursive: true });
  const targetPath = path.join(targetDir, `${Date.now()}-${safeName}`);
  fs.writeFileSync(targetPath, buffer);
  return targetPath;
}
