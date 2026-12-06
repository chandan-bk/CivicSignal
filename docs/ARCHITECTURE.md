# CivicSignal System Architecture

## Overview
CivicSignal follows the operational lifecycle **Report → Understand → Prioritize → Route → Resolve** inside a unified Next.js App Router application.

## Architectural Layers

1. **Presentation Layer (`src/app`, `src/components`)**
   - **Citizen Portal (`/citizen`, `/citizen/report`, `/citizen/complaints/[id]`)**: Guided 4-step reporting wizard with image upload preview, browser GPS + interactive OpenStreetMap pin selector, tracking ID generation, status progress visualization, and notification updates.
   - **Authority Command Center (`/dashboard`, `/complaints`, `/complaints/[id]`, `/map`, `/analytics`, `/departments`)**: Guarded by role-based authorization (`administrator` or `department_officer`). Provides live database KPIs, city intelligence summaries, clustered Leaflet map with hotspot zones, Recharts analytics, duplicate candidate review, and department routing.

2. **Server-Side API & Security Boundary (`src/app/api`)**
   - All API keys (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) remain strictly server-side.
   - Input payloads are validated with Zod (`src/lib/validation/schemas.ts`).
   - Uploaded images are validated for MIME type (`image/jpeg`, `image/png`, `image/webp`) and file size (≤ 5 MB).
   - Rate limiting (`src/lib/utils/rate-limit.ts`) protects complaint submission endpoints.

3. **Intelligence Engines (`src/lib/ai`)**
   - **Gemini Multimodal Analyzer (`gemini-analyzer.ts`)**: Sends text + base64 photo evidence to Google Gemini with strict JSON schema output and Zod validation. Never blocks complaint persistence on failure; marks AI status `pending` and falls back gracefully.
   - **Explainable Severity Engine (`severity-engine.ts`)**: Produces a 0–100 score and priority tier (`Critical`, `High`, `Medium`, `Low`) from AI/category baseline, public safety hazard cues, location sensitivity, cluster density, and age escalation, always paired with explicit reasoning and an uncertainty disclaimer.
   - **Duplicate Detector (`duplicate-detector.ts`)**: Combines Haversine geographic proximity, category compatibility, token Jaccard similarity, and reporting time delta to surface candidate duplicates with transparent human-readable explanations.

4. **Persistence Layer (`src/lib/services`, `src/lib/supabase`, `supabase/migrations`)**
   - **Live Mode**: Uses Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Supabase Private Storage (`complaint-media`), and Row Level Security.
   - **Unconfigured Fallback**: When Supabase environment variables are absent, activates the clearly labeled Local Demo Store (`.civicsignal-demo-db.json`) with seeded `is_demo: true` records so evaluators can test every flow without crashing.
