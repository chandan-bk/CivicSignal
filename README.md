# CivicSignal

**Turning citizen signals into smarter civic action.**

CivicSignal is an AI-powered civic intelligence and urban issue management platform built with Next.js (App Router), TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, Storage, RLS), Google Gemini AI, Leaflet / OpenStreetMap, and Recharts.

**Core Operational Pipeline:** `Report → Understand → Prioritize → Route → Resolve`

---

## Key Capabilities

### Citizen Portal (`/citizen`, `/citizen/report`)
- Register and sign in securely via Supabase Auth (or test immediately in Local Demo Store mode).
- 4-step guided issue reporting: photo evidence upload (JPEG/PNG/WebP ≤ 5 MB), browser GPS or interactive OpenStreetMap pin selection, category selection, and description.
- Automatic tracking ID generation (`CS-2026-XXXX`).
- Real-time status timeline, department routing visibility, and notification alerts.
- Fault-tolerant submission: reports succeed even when Gemini AI is unavailable (`AI Pending`).

### Authority Command Center (`/dashboard`, `/complaints`, `/map`, `/analytics`, `/departments`)
- Role-protected access (`administrator` and `department_officer` only).
- Live metrics computed from database records (total, open, critical, resolved, average resolution time, pending duplicates).
- Google Gemini multimodal assessment with confidence, explicit uncertainty notes, explainable severity breakdown (0–100), and manual authority override with audit logging.
- Intelligent duplicate detection combining Haversine distance, category compatibility, text similarity, and time proximity—with human confirmation/dismissal controls.
- Clustered OpenStreetMap geospatial view with severity markers, hotspot overlays, and multi-axis filters.
- Recharts analytics for 7-day submission/resolution trends, priority tiers, categories, and department workload.

---

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase project keys and `GEMINI_API_KEY`.
   > **Note:** If credentials are omitted, CivicSignal runs safely in **Local Demo Store** mode with clearly labeled `Sample Data` records so you can test all Citizen and Authority flows immediately.

3. Run Supabase migrations (when connecting live Supabase):
   Execute in order in your Supabase SQL Editor:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_storage_and_triggers.sql`
   - `supabase/seed.sql`

4. Start the development server:
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000` (and `/setup` for live credential diagnostics).

---

## Documentation
- [Architecture Overview](docs/ARCHITECTURE.md)
- [Database Schema & RLS](docs/DATABASE.md)
- [Development Progress](docs/DEVELOPMENT.md)
