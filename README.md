OUTPUT LINK : https://fieldpulseagri.netlify.app
# FieldPulse

**Field-first smart agriculture & crop management platform for Tamil Nadu** — combining FAO-56 agronomy engines, bilingual English/Tamil UX, live government & weather data ingestion, and an extension-officer triage dashboard.

FieldPulse runs with **zero mandatory API keys** out of the box (live weather via Open-Meteo works automatically) and gracefully degrades through explicit data-provenance badges (`LIVE`, `CACHED`, `MANUAL`, `FALLBACK`) so farmers and officers always know where a number came from.

---

## Table of Contents

- [Key Features](#key-features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Agronomy Coverage](#agronomy-coverage)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Available Scripts](#available-scripts)
- [Configuration (`.env`)](#configuration-env)
- [Data Provenance & Refresh Cadences](#data-provenance--refresh-cadences)
- [Backend API Reference](#backend-api-reference)
- [Officer CSV Upload Formats](#officer-csv-upload-formats)
- [Database Schema](#database-schema)
- [Core Agronomy Engines](#core-agronomy-engines)
- [Verification & Quality Checks](#verification--quality-checks)
- [Project Structure](#project-structure)
- [Limitations & Data Disclaimer](#limitations--data-disclaimer)

---

## Key Features

### Five Role-Aware Views

| Screen | Component | Highlights |
| --- | --- | --- |
| **Today (Home)** | `src/components/home/TodayHomeView.tsx` | Active plot switcher & plot creation, living crop visualization (`LivingCropWidget`), wavy water vessel gauge (`WavyWaterVessel`), seasonal backdrop (`SeasonalBackdrop`), crop health score, phenology stage, daily weather & ET₀ summary, field observation tiles, irrigation action logging, and quick voice/read-aloud cues. |
| **Disease Shield** | `src/components/disease/DiseaseShieldView.tsx` | 10-day weather-driven disease/pest risk forecast boosted by field observations and neighboring outbreak reports, structured **Symptom Triage** (honestly confidence-capped below 90%), **Leaf Signature** heuristic matcher with demo leaf samples, **Safe Spray Window** guardrail (blocks spraying during rain/high wind), and neighbor outbreak reporting. |
| **Resources & Schedule** | `src/components/resources/ResourcesScheduleView.tsx` | FAO-56 irrigation planner capped at each district's sustainable groundwater extraction limit, pump-runtime sizing (`HP`) aligned to farm power windows (`morning`, `afternoon`, `night`, `anytime`), irrigation method comparison (`flood`, `furrow`, `sprinkler`, `drip`), stage-wise NPK nutrient plan with rain wash-off warnings, and seasonal water/money savings summary. |
| **Yield & Economics** | `src/components/economics/YieldEconomicsView.tsx` | Yield-gap attribution (water vs. disease losses), full P&L and break-even price (per tonne & per quintal), live/baseline mandi rate integration, crop suitability ranking by district water budget, post-harvest spoilage & market-timing guidance, and insurance event logging. |
| **Extension Officer** | `src/components/officer/ExtensionOfficerView.tsx` | District-level risk ranking combining CGWB extraction stage, active severe outbreaks, and sensor confidence; outbreak triage workflow (`New` → `Under Review`, etc.); live groundwater readings per district; and built-in **CSV bulk uploader** for mandi rates, groundwater bulletins, and fertilizer MRPs. |

### Cross-Cutting Capabilities

- **Full Bilingual Support (EN / தமிழ்):** Complete English and Tamil localization with **372 verified dictionary keys**, Tamil script checks, interpolation placeholder parity, dynamic `<html lang>` and document title switching, and localized entity names (districts, crops, zones, diseases, NPK stages, power windows).
- **Real-Time Updates via SSE:** The browser subscribes to `/api/stream` (Server-Sent Events) with exponential-backoff reconnection to receive live connector syncs, CSV uploads, and outbreak updates immediately.
- **Offline-First Caching:** Persists plots, outbreaks, insurance logs (`fieldpulse_state_v2`), selected language (`fieldpulse_lang_v1`), and the last live server payload (`fieldpulse_live_cache_v1`) in `localStorage`.
- **Honest Data Provenance Bar:** Sticky top status bar (`LiveDataStatusBar`) shows SSE connectivity, backend reachability, per-connector provenance badges, row counts, sync timestamps, and a manual refresh trigger.

---

## Architecture

```mermaid
flowchart LR
  subgraph External["External Data Sources"]
    OM["Open-Meteo Weather & FAO ET0 API (No Key)"]
    AG["data.gov.in / Agmarknet API (Optional Key)"]
    WR["India-WRIS / TN PWD-WRD Endpoint (Optional)"]
    FR["Dept. of Fertilizers MRP Feed (Optional)"]
  end

  subgraph Server["Node.js Backend (Port 4000)"]
    CON["Connectors + CSV Ingest"]
    DB[("SQLite (node:sqlite, WAL)")]
    API["HTTP REST API + SSE (/api/stream)"]
  end

  subgraph Client["React + Vite Frontend (Port 5174)"]
    LDC["liveDataClient + localStorage Cache"]
    ENG["Pure TS Agronomy Engines"]
    UI["5 Bilingual Views (EN / TA)"]
  end

  OM --> CON
  AG --> CON
  WR --> CON
  FR --> CON
  CON --> DB
  DB --> API
  API -->|"REST + Vite Proxy (/api)"| LDC
  API -->|"Server-Sent Events"| LDC
  LDC --> ENG
  ENG --> UI
  UI -->|"Outbreak POST/PATCH & CSV Upload"| API
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript 5.7, Vite 6, Tailwind CSS 3, `lucide-react`, `clsx`, `tailwind-merge`
- **Typography:** Google Fonts — `Fraunces` (display serif), `Plus Jakarta Sans` (body), `JetBrains Mono` (data/badges), `Noto Sans Tamil` (Tamil script)
- **Backend:** Zero-framework Node.js HTTP server (`node:http`) with built-in `node:sqlite` (`DatabaseSync`, WAL mode) and TypeScript executed directly via `--experimental-strip-types`
- **Testing & Audits:** Custom zero-dependency Node.js verification suites (`src/verify_engines.ts`, `src/verify_i18n.ts`)

---

## Agronomy Coverage

Curated Tamil Nadu baselines live in `src/data/agronomyData.ts` (with Tamil mappings in `src/data/entityTamil.ts`):

- **11 Districts:** Thanjavur, Tiruvarur, Salem, Coimbatore, Erode, Madurai, Dharmapuri, Tiruvallur, Tirunelveli, Kanniyakumari, Ramanathapuram
- **8 Crops:** Paddy (Rice), Cotton, Sugarcane, Groundnut, Maize, Banana, Tomato, Finger Millet (Ragi)
- **7 Seasons:** Kuruvai, Samba, Navarai, Sornavari / Kar, Kharif (Monsoon), Rabi (Winter), Summer / Zaid
- **5 Soil Types:** Fertile Alluvial Soil, Red Sandy Loam, Deep Black Cotton Soil, Clay Loam, Laterite Soil
- **12 Diseases & Pests:** Rice Blast, Sheath Blight, Brown Plant Hopper (BPH), Pink Bollworm, Whitefly & Leaf Curl, Tikka Leaf Spot, Collar Rot, Fall Armyworm (FAW), Red Rot, Sigatoka Leaf Spot, Early / Late Blight, Finger Millet Blast
- **4 Irrigation Methods:** `flood`, `furrow`, `sprinkler`, `drip`
- **4 Power Windows:** `morning`, `afternoon`, `night`, `anytime`

---

## Prerequisites

- **Node.js 22.5+ (Node.js 24 LTS recommended)** — required for built-in `node:sqlite` and `--experimental-strip-types` (verified on Node.js `v24.20.0`).
- **npm** (bundled with Node.js).

> No external database server or `dotenv` package is required. The backend includes a minimal `.env` parser and creates/seeds `server/data/fieldpulse.sqlite` automatically on startup.

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables (optional)

```bash
cp .env.example .env
```

Edit `.env` to add your optional `DATA_GOV_API_KEY`, `WRIS_API_ENDPOINT`, or `FERTILIZER_FEED_ENDPOINT`. Even without editing `.env`, Open-Meteo weather syncing runs automatically.

### 3. Start the live data backend (Terminal 1)

```bash
npm run server
```

Starts the HTTP + SSE server on `http://127.0.0.1:4000`, initializes and seeds SQLite if empty, and kicks off an initial non-blocking sync for all connectors.

### 4. Start the Vite frontend dev server (Terminal 2)

```bash
npm run dev
```

Starts the app on `http://localhost:5174` (`host: true`) and proxies all `/api/*` requests to `http://localhost:4000` (configured in `vite.config.ts`).

> **Tip:** The frontend also works standalone without the backend running—it falls back gracefully to cached `localStorage` data and curated reference baselines, clearly labeled as `FALLBACK` or `CACHED`.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite development server on port `5174` with `/api` proxied to port `4000`. |
| `npm run server` | Runs the Node.js backend (`node --experimental-strip-types server/index.ts`). |
| `npm run build` | Type-checks the frontend (`tsc`) and builds the production bundle into `dist/`. |
| `npm run build:server` | Type-checks the backend (`tsc -p tsconfig.server.json --noEmit`). |
| `npm run preview` | Previews the built `dist/` bundle locally via Vite. |
| `npm run verify:engines` | Runs the automated agronomy engine verification suite (`src/verify_engines.ts`). |
| `npm run verify:i18n` | Audits EN/TA dictionary key parity, Tamil script coverage, and placeholder parity (`src/verify_i18n.ts`). |
| `npm run verify` | Runs both `verify:engines` and `verify:i18n`. |

---

## Configuration (`.env`)

Copy `.env.example` to `.env` in the project root. Never commit real API keys to Git.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Backend HTTP/SSE server port. |
| `HOST` | `127.0.0.1` | Backend bind address. |
| `OPEN_METEO_ENABLED` | `true` | Set to `false` to disable live Open-Meteo weather/ET₀ fetching. |
| `IMD_API_ENDPOINT` | *(empty)* | Reserved for optional IMD custom endpoint override (not yet wired in `weatherConnector.ts`). |
| `DATA_GOV_API_KEY` | *(empty)* | Free API key from [data.gov.in](https://data.gov.in) for daily Tamil Nadu Agmarknet mandi rates. |
| `AGMARKNET_RESOURCE_ID` | `9ef84268-d588-465a-a308-a864a43d0070` | data.gov.in resource ID for Agmarknet commodity prices. |
| `WRIS_API_ENDPOINT` | *(empty)* | Optional JSON feed URL for India-WRIS / TN PWD-WRD groundwater telemetry. |
| `FERTILIZER_FEED_ENDPOINT` | *(empty)* | Optional JSON feed URL for Dept. of Fertilizers GoI MRP schedules. |
| `WEATHER_REFRESH_MINUTES` | `15` | Weather connector polling cadence (minutes). |
| `MANDI_REFRESH_MINUTES` | `180` | Mandi prices polling cadence (minutes). |
| `GROUNDWATER_REFRESH_MINUTES` | `360` | Groundwater telemetry polling cadence (minutes). |
| `RATES_REFRESH_MINUTES` | `1440` | Fertilizer MRP polling cadence (minutes). |

---

## Data Provenance & Refresh Cadences

Every dataset row and ingestion run carries an explicit provenance status:

- **`LIVE`** — Successfully fetched from an external live API endpoint (e.g., Open-Meteo, data.gov.in, WRIS, or fertilizer feed).
- **`MANUAL`** — Uploaded directly by an extension officer via CSV (`POST /api/admin/upload/:dataset`).
- **`CACHED`** — Previous snapshot retained because a connector is disabled, returned zero matching records, or encountered a transient network error.
- **`FALLBACK`** — Curated TNAU / CGWB / FAO-56 / CACP / GoI baseline seeded into SQLite until a live source or CSV upload replaces it.

Background intervals in `server/index.ts` follow realistic real-world cadences (15m weather, 3h mandi, 6h groundwater, 24h fertilizer rates) plus a 30-second SSE heartbeat—no synthetic jitter is generated.

---

## Backend API Reference

Base URL: `http://127.0.0.1:4000` (proxied as `/api/*` through Vite on port `5174`). All JSON responses include permissive CORS headers for local development.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness check returning `{ ok, time, sseClients }`. |
| `GET` | `/api/stream` | Server-Sent Events stream emitting `connected`, `sync`, `upload`, `outbreak`, and `heartbeat` events. |
| `GET` | `/api/bootstrap` | Combined initial payload: `districts`, `crops`, `mandiPrices`, `fertilizerRates`, `groundwaterReadings`, `weatherByDistrict`, `outbreakReports`, and `sources`. |
| `GET` | `/api/sources/status` | Per-connector status, row count, last sync timestamp, cadence, and last error. |
| `GET` | `/api/weather` | Weather observations. Optional query: `?district=<id>`. |
| `GET` | `/api/mandi` | Mandi prices. Optional queries: `?district=<id>&crop=<id>`. |
| `GET` | `/api/groundwater` | Groundwater readings. Optional query: `?district=<id>`. |
| `GET` | `/api/fertilizers` | Subsidized fertilizer MRP schedule rows. |
| `POST` | `/api/sync/:connector` | Manually triggers a connector (`weather`, `mandi`, `groundwater`, `fertilizers`, or `all`) and broadcasts an SSE `sync` event. |
| `POST` | `/api/admin/upload/:dataset` | Ingests CSV data for `mandi`, `groundwater`, or `fertilizers` (accepts raw CSV text or `{ "csv": "..." }` JSON) and broadcasts an SSE `upload` event. |
| `POST` | `/api/outbreaks` | Creates a new outbreak report (`status: "New"`) and broadcasts an SSE `outbreak` event. |
| `PATCH` | `/api/outbreaks/:id` | Updates an outbreak report's `status` and broadcasts an SSE `outbreak` event. |

### Example Requests

```bash
# Trigger a manual weather sync
curl -X POST http://127.0.0.1:4000/api/sync/weather

# Filter mandi prices for Thanjavur paddy
curl "http://127.0.0.1:4000/api/mandi?district=thanjavur&crop=paddy"

# Report a new outbreak
curl -X POST http://127.0.0.1:4000/api/outbreaks \
  -H "Content-Type: application/json" \
  -d '{"districtId":"thanjavur","cropId":"paddy","threatName":"Rice Blast","locationNote":"East canal bund","distanceKm":1.8,"severity":"Watch"}'
```

---

## Officer CSV Upload Formats

Officers can upload CSVs from the **Extension Officer** screen or via `POST /api/admin/upload/:dataset`. Rows imported via CSV are tagged with provenance `MANUAL`.

### `mandi`

Headers accepted (case-insensitive): `district_id` (or `district`), `crop_id` (or `crop`), `modal_price_qtl` (or `price_qtl`), plus optional `market_name`, `variety`, `min_price_qtl`, `max_price_qtl`, `arrivals_tonnes`, `price_date`, `source_name`.

```csv
district_id,crop_id,market_name,modal_price_qtl,arrivals_tonnes
thanjavur,paddy,Thanjavur APMC,2480,120
coimbatore,cotton,Pollachi Market,7450,35
```

### `groundwater`

Headers accepted: `district_id` (or `district`), `depth_mbgl`, plus optional `station_id`, `extraction_stage_pct`, `cgwb_category`, `reading_date`, `source_name`. When `cgwb_category` is omitted, it is classified automatically (`>100` Over-Exploited, `>90` Critical, `>70` Semi-Critical, else Safe). Also updates the corresponding `districts` row.

```csv
district_id,station_id,depth_mbgl,extraction_stage_pct
salem,TN-WRD-SAL-01,23.4,141
thanjavur,TN-WRD-THA-01,8.1,79
```

### `fertilizers`

Headers accepted: `code`, `subsidized_price_inr` (or `price_inr`), plus optional `name_en`, `name_ta`, `bag_weight_kg`, `effective_from`, `source_name`. Existing `name_en`, `name_ta`, and `bag_weight_kg` values are preserved when omitted.

```csv
code,bag_weight_kg,subsidized_price_inr,effective_from
UREA,45,266.5,2026-04-01
DAP,50,1350,2026-04-01
```

> **Note:** The built-in CSV parser in `server/connectors/csvIngest.ts` splits rows on plain commas and strips outer quotes, so avoid embedded commas inside cell values.

---

## Database Schema

SQLite file: `server/data/fieldpulse.sqlite` (WAL mode enabled automatically via `server/db.ts`).

| Table | Purpose |
| --- | --- |
| `districts` | 11 Tamil Nadu districts with coordinates, dominant soil, CGWB category, extraction stage %, sustainable daily cap (mm), and sensor confidence. |
| `crops` | 8 crop profiles with duration, phase `Kc` coefficients (`kc_json`), `Ky` stress factor, MSP (INR/tonne), and benchmark yield. |
| `mandi_prices` | District × crop regulated market min/modal/max prices (INR/quintal) and arrival volumes. |
| `fertilizer_rates` | Subsidized MRP schedule for `UREA`, `DAP`, `MOP`, `COMPLEX`, and `SSP`. |
| `weather_observations` | Latest observation and 10-day forecast JSON per district (including FAO `ET0` and estimated leaf-wetness hours). |
| `groundwater_readings` | Station-level depth (mbgl), extraction stage %, and CGWB classification per district. |
| `outbreak_reports` | Farmer- and officer-logged pest/disease sightings with severity, distance, and triage status. |
| `ingestion_runs` | Audit log of every connector sync and CSV upload (timestamps, rows upserted, status, source, error). |

---

## Core Agronomy Engines

All engines in `src/engine/` are pure, deterministic TypeScript modules that run directly in the browser and in Node.js verification tests:

- **`src/engine/cropHealth.ts`**
  - `computePhenology()` — Computes days since sowing, growth stage index/label, and current `Kc` crop coefficient.
  - `evaluateCropHealth()` — Combines water adequacy, weather stress, and disease risk into an overall score and state (`Thriving`, `Needs Attention`, `At Risk`, `Critical`).
- **`src/engine/diseaseRisk.ts`**
  - `forecastDiseaseRisks()` — Forecasts threat scores per crop from 10-day weather/leaf-wetness data with field observation and neighbor outbreak boosts.
  - `runSymptomTriage()` — Structured diagnostic matcher with confidence capped below 90%.
  - `matchLeafSignature()` — Heuristic leaf-pattern matcher for demo leaf samples.
  - `evaluateSprayWindow()` — Safe-spray guardrail blocking application under rain or high-wind conditions.
- **`src/engine/resources.ts`**
  - `computeIrrigationPlan()` — FAO-56 ET₀ × Kc irrigation requirement capped to the district's sustainable groundwater cap, with 7-day power-window schedule and pump runtime.
  - `computeNutrientPlan()` — Stage-wise NPK plan with rain wash-off warnings.
  - `computeResourceSavings()` — Seasonal water and cost savings comparing active irrigation method to flood baseline.
- **`src/engine/economics.ts`**
  - `computeYieldGap()` — Splits projected yield loss into water-stress vs. disease-risk attribution.
  - `computeFarmEconomics()` — Costs, revenue, net profit, and break-even price (per tonne & per quintal).
  - `compareCropSuitability()` — Ranks crops against district profile and water budget.
  - `evaluateMarketTiming()` — Evaluates post-harvest spoilage risk and sell/hold guidance.

---

## Verification & Quality Checks

Run the automated checks before shipping changes:

```bash
# Run agronomy engine assertions + EN/TA i18n parity audit
npm run verify

# Type-check and build frontend
npm run build

# Type-check backend server
npm run build:server
```

Current verification baseline:
- `verify:engines` — 22 assertions covering forecasts, phenology, disease risk & triage, safe-spray guardrails, FAO-56 sustainable irrigation caps, drip vs. flood savings, rain wash-off warnings, yield-gap attribution, economics/break-even, crop suitability ranking, and post-harvest spoilage risk.
- `verify:i18n` — Audits all **372 / 372** English/Tamil dictionary keys, Tamil script coverage, and `{placeholder}` parity across 10 TSX component files.

---

## Project Structure

```text
fieldpulse/
├── .env.example                    # Sample environment config for live APIs & cadences
├── index.html                      # App shell, favicon & Google Fonts
├── package.json                    # Scripts & dependencies (v1.1.0)
├── tailwind.config.js              # Custom parchment / loam / leaf / terra / harvest palette
├── tsconfig.json                   # Frontend TypeScript config
├── tsconfig.server.json            # Backend TypeScript config (NodeNext)
├── vite.config.ts                  # Vite config (port 5174, /api -> :4000 proxy)
├── server/
│   ├── index.ts                    # Node.js HTTP server, REST API, SSE stream & schedulers
│   ├── db.ts                       # node:sqlite initialization, schema & baseline seeding
│   ├── node-globals.d.ts           # Minimal Node global type declarations
│   ├── connectors/
│   │   ├── weatherConnector.ts     # Open-Meteo live weather & FAO ET0 connector
│   │   ├── mandiConnector.ts       # data.gov.in / Agmarknet mandi price connector
│   │   ├── groundwaterConnector.ts # India-WRIS / TN PWD-WRD groundwater connector
│   │   ├── fertilizerConnector.ts  # GoI fertilizer MRP feed connector
│   │   └── csvIngest.ts            # Officer CSV ingestion (mandi, groundwater, fertilizers)
│   └── data/
│       └── fieldpulse.sqlite       # Local SQLite database (auto-created & WAL-enabled)
└── src/
    ├── main.tsx                    # React entry point
    ├── App.tsx                     # Root state, persistence, SSE subscription & routing
    ├── index.css                   # Almanac styles & animations
    ├── types/
    │   └── fieldpulse.ts           # Shared TypeScript domain interfaces
    ├── data/
    │   ├── agronomyData.ts         # Curated TN districts, crops, seasons, soils & diseases
    │   ├── entityTamil.ts          # Localized Tamil mappings for domain entities
    │   ├── sampleData.ts           # Synthetic demo plots, outbreaks, leaf & insurance seeds
    │   └── translations.ts         # Translation helpers
    ├── i18n/
    │   ├── index.ts                # `tr()` and `pick()` localization helpers
    │   ├── en.ts                   # English dictionary (372 keys)
    │   └── ta.ts                   # Tamil dictionary (372 keys)
    ├── engine/
    │   ├── cropHealth.ts           # Phenology & crop health scoring
    │   ├── diseaseRisk.ts          # Risk forecast, triage, leaf matcher & spray guardrail
    │   ├── resources.ts            # FAO-56 irrigation, NPK plan & seasonal savings
    │   └── economics.ts            # Yield gap, P&L, suitability & market timing
    ├── services/
    │   └── liveDataClient.ts       # REST client, SSE subscriber & localStorage cache
    ├── components/
    │   ├── common/                 # AppShell, LiveDataStatusBar
    │   ├── home/                   # TodayHomeView
    │   ├── disease/                # DiseaseShieldView
    │   ├── resources/              # ResourcesScheduleView
    │   ├── economics/              # YieldEconomicsView
    │   ├── officer/                # ExtensionOfficerView
    │   └── visuals/                # LivingCropWidget, WavyWaterVessel, SeasonalBackdrop
    ├── verify_engines.ts           # Automated agronomy engine test suite
    └── verify_i18n.ts              # Automated EN/TA i18n parity audit
```

---

## Limitations & Data Disclaimer

- **Demo Seed Data:** Initial plots (`North Canal Field`, `Red Well Block`, `West Bund Maize`, etc.), leaf sample cases, outbreak seeds, and insurance event logs in `src/data/sampleData.ts` are **synthetic demo data** clearly labeled for demonstration and exploration.
- **Heuristic Leaf Diagnostics:** Symptom triage and leaf-signature matching use deterministic rule-based heuristics (not a trained computer-vision model) and intentionally cap confidence below 90%. Always confirm severe outbreaks with a local agricultural extension officer.
- **Reference Baselines:** When optional external APIs (`DATA_GOV_API_KEY`, `WRIS_API_ENDPOINT`, `FERTILIZER_FEED_ENDPOINT`) are unconfigured, FieldPulse serves curated baseline values explicitly tagged `FALLBACK`.
- **Local Development Defaults:** The backend enables permissive CORS (`*`) and has no authentication layer on `/api/admin/upload/*` or `/api/outbreaks/*`. Place it behind authentication and proper origin restrictions before exposing it publicly.
