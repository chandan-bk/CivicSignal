# CivicSignal Database Schema & Security Design

## Entity Relationship Summary

| Table | Purpose | Key Constraints & Indexes |
| --- | --- | --- |
| `departments` | Municipal departments & SLA targets | Unique `slug`, positive `sla_hours` |
| `profiles` | Extends `auth.users` with role (`citizen`, `administrator`, `department_officer`) | Foreign key to `auth.users`, `department_id` |
| `complaints` | Core civic issue reports | Unique `complaint_number` (`CS-YYYY-XXXX`), `severity_score` 0–100, `is_demo` flag, indexes on `status`, `category`, `priority`, `(latitude, longitude)` |
| `complaint_media` | Metadata for uploaded photos in private `complaint-media` Storage bucket | Foreign key `complaint_id` cascade |
| `ai_analyses` | Gemini assessments, severity factor breakdown, confidence, and authority overrides | `confidence` 0–1, `severity_breakdown` JSONB |
| `complaint_assignments` | Routing history linking complaints to departments and officers | Foreign keys to `complaints` and `departments` |
| `duplicate_links` | Spatial/textual duplicate candidates and authority review state (`pending`, `confirmed_duplicate`, `dismissed`) | `no_self_duplicate` check, unique pair constraint |
| `status_history` | Immutable audit log of status changes and operational notes | Foreign key `complaint_id` cascade |
| `notifications` | User-scoped status update alerts | Indexed on `(user_id, read_at)` |

## Row Level Security (RLS)
- **Citizens** can read only their own `complaints`, `complaint_media`, `ai_analyses`, `status_history`, and `notifications` (plus explicitly flagged `is_demo = TRUE` demonstration rows). Citizens cannot elevate their `role` in `profiles` or invoke authority updates.
- **Administrators & Department Officers** (`is_authority(auth.uid())`) can read all municipal complaints, assign departments, update statuses, review duplicates, and insert override records.
- **Storage Bucket (`complaint-media`)**: Private bucket (5 MB max, JPEG/PNG/WebP). Signed URLs are generated server-side after ownership/authority verification.

## Migration Files
Run in order in Supabase SQL Editor:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_storage_and_triggers.sql`
4. `supabase/seed.sql`
