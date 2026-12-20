import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { CROP_PROFILES, DISTRICT_PROFILES } from '../src/data/agronomyData.ts';
import { INITIAL_OUTBREAK_REPORTS } from '../src/data/sampleData.ts';
import { ZONE_TA } from '../src/data/entityTamil.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(__dirname, 'data', 'fieldpulse.sqlite');
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);

export type ProvenanceStatus = 'LIVE' | 'CACHED' | 'MANUAL' | 'FALLBACK';

export function initDatabase(): void {
  db.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS districts (
      id TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_ta TEXT NOT NULL,
      zone_en TEXT NOT NULL,
      zone_ta TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      dominant_soil_id TEXT NOT NULL,
      cgwb_category TEXT NOT NULL,
      extraction_stage_pct REAL NOT NULL,
      sustainable_cap_mm REAL NOT NULL,
      sensor_confidence TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crops (
      id TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_ta TEXT NOT NULL,
      category TEXT NOT NULL,
      duration_days INTEGER NOT NULL,
      kc_json TEXT NOT NULL,
      ky_factor REAL NOT NULL,
      msp_inr_tonne REAL NOT NULL,
      benchmark_yield_t_acre REAL NOT NULL,
      updated_at TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mandi_prices (
      id TEXT PRIMARY KEY,
      district_id TEXT NOT NULL,
      market_name TEXT NOT NULL,
      crop_id TEXT NOT NULL,
      variety TEXT NOT NULL,
      min_price_qtl REAL NOT NULL,
      modal_price_qtl REAL NOT NULL,
      max_price_qtl REAL NOT NULL,
      arrivals_tonnes REAL NOT NULL,
      price_date TEXT NOT NULL,
      fetched_at TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fertilizer_rates (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_ta TEXT NOT NULL,
      bag_weight_kg REAL NOT NULL,
      subsidized_price_inr REAL NOT NULL,
      effective_from TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS weather_observations (
      district_id TEXT PRIMARY KEY,
      temp_c REAL NOT NULL,
      temp_max_c REAL NOT NULL,
      temp_min_c REAL NOT NULL,
      humidity_pct REAL NOT NULL,
      rain_mm REAL NOT NULL,
      wind_kmh REAL NOT NULL,
      eto_mm REAL NOT NULL,
      forecast_json TEXT NOT NULL,
      observed_at TEXT NOT NULL,
      fetched_at TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS groundwater_readings (
      district_id TEXT PRIMARY KEY,
      station_id TEXT NOT NULL,
      depth_mbgl REAL NOT NULL,
      extraction_stage_pct REAL NOT NULL,
      cgwb_category TEXT NOT NULL,
      reading_date TEXT NOT NULL,
      fetched_at TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS outbreak_reports (
      id TEXT PRIMARY KEY,
      district_id TEXT NOT NULL,
      crop_id TEXT NOT NULL,
      threat_name TEXT NOT NULL,
      location_note TEXT NOT NULL,
      distance_km REAL NOT NULL,
      severity TEXT NOT NULL,
      status TEXT NOT NULL,
      reported_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ingestion_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      connector_name TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finished_at TEXT NOT NULL,
      rows_upserted INTEGER NOT NULL,
      status TEXT NOT NULL,
      source_name TEXT NOT NULL,
      error TEXT
    );
  `);

  seedInitialBaselines();
}

function seedInitialBaselines(): void {
  const now = new Date().toISOString();

  const districtCount = (db.prepare('SELECT COUNT(*) as c FROM districts').get() as { c: number }).c;
  if (districtCount === 0) {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO districts
      (id, name_en, name_ta, zone_en, zone_ta, lat, lng, dominant_soil_id, cgwb_category, extraction_stage_pct, sustainable_cap_mm, sensor_confidence, updated_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of DISTRICT_PROFILES) {
      stmt.run(
        d.id,
        d.name,
        d.tamilName,
        d.zone,
        ZONE_TA[d.zone] ?? d.zone,
        d.lat,
        d.lng,
        d.dominantSoilId,
        d.cgwbCategory,
        d.extractionStagePercent,
        d.sustainableDailyCapMm,
        d.sensorConfidence,
        now,
        'TNAU / CGWB Curated Reference Baseline',
        'FALLBACK'
      );
    }
  }

  const cropCount = (db.prepare('SELECT COUNT(*) as c FROM crops').get() as { c: number }).c;
  if (cropCount === 0) {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO crops
      (id, name_en, name_ta, category, duration_days, kc_json, ky_factor, msp_inr_tonne, benchmark_yield_t_acre, updated_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of CROP_PROFILES) {
      stmt.run(
        c.id,
        c.name,
        c.tamilName,
        c.category,
        c.durationDays,
        JSON.stringify(c.kcByPhase),
        c.kyFactor,
        c.defaultPricePerTonne,
        c.baseYieldTonnesPerAcre,
        now,
        'TNAU / FAO-56 / CACP Reference Baseline',
        'FALLBACK'
      );
    }
  }

  const fertCount = (db.prepare('SELECT COUNT(*) as c FROM fertilizer_rates').get() as { c: number }).c;
  if (fertCount === 0) {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO fertilizer_rates
      (id, code, name_en, name_ta, bag_weight_kg, subsidized_price_inr, effective_from, updated_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const rows = [
      ['urea', 'UREA', 'Neem-Coated Urea (46% N)', 'வேம்பு பூசிய யூரியா (46% N)', 45, 266.5, '2025-04-01'],
      ['dap', 'DAP', 'DAP (18-46-0)', 'டி.ஏ.பி (18-46-0)', 50, 1350, '2025-04-01'],
      ['mop', 'MOP', 'Muriate of Potash (0-0-60)', 'பொட்டாஷ் (MOP)', 50, 1650, '2025-04-01'],
      ['complex', 'COMPLEX', 'NPK Complex (20-20-0-13)', 'காம்ப்ளெக்ஸ் உரம் (20-20-0-13)', 50, 1470, '2025-04-01'],
      ['ssp', 'SSP', 'Single Super Phosphate', 'சூப்பர் பாஸ்பேட் (SSP)', 50, 515, '2025-04-01'],
    ] as const;
    for (const [id, code, en, ta, kg, price, eff] of rows) {
      stmt.run(id, code, en, ta, kg, price, eff, now, 'Dept. of Fertilizers GoI Indicative MRP (Baseline)', 'FALLBACK');
    }
  }

  const mandiCount = (db.prepare('SELECT COUNT(*) as c FROM mandi_prices').get() as { c: number }).c;
  if (mandiCount === 0) {
    const todayDate = now.split('T')[0];
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO mandi_prices
      (id, district_id, market_name, crop_id, variety, min_price_qtl, modal_price_qtl, max_price_qtl, arrivals_tonnes, price_date, fetched_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of DISTRICT_PROFILES) {
      for (const c of CROP_PROFILES) {
        const modalQtl = Math.round(c.defaultPricePerTonne / 10);
        stmt.run(
          `${d.id}:${c.id}`,
          d.id,
          `${d.name} Regulated Market`,
          c.id,
          c.varietyExample.split('/')[0].trim(),
          Math.round(modalQtl * 0.94),
          modalQtl,
          Math.round(modalQtl * 1.06),
          45,
          todayDate,
          now,
          'Curated Baseline (Configure DATA_GOV_API_KEY or upload CSV)',
          'FALLBACK'
        );
      }
    }
  }

  const gwCount = (db.prepare('SELECT COUNT(*) as c FROM groundwater_readings').get() as { c: number }).c;
  if (gwCount === 0) {
    const todayDate = now.split('T')[0];
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO groundwater_readings
      (district_id, station_id, depth_mbgl, extraction_stage_pct, cgwb_category, reading_date, fetched_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of DISTRICT_PROFILES) {
      stmt.run(
        d.id,
        `TN-WRD-${d.id.slice(0, 3).toUpperCase()}-01`,
        d.waterTableMbgl,
        d.extractionStagePercent,
        d.cgwbCategory,
        todayDate,
        now,
        'CGWB / TN PWD Curated Baseline (Configure WRIS_API_ENDPOINT or upload CSV)',
        'FALLBACK'
      );
    }
  }

  const obCount = (db.prepare('SELECT COUNT(*) as c FROM outbreak_reports').get() as { c: number }).c;
  if (obCount === 0) {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO outbreak_reports
      (id, district_id, crop_id, threat_name, location_note, distance_km, severity, status, reported_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of INITIAL_OUTBREAK_REPORTS) {
      stmt.run(r.id, r.districtId, r.cropId, r.threatName, r.locationNote, r.distanceKm, r.severity, r.status, now);
    }
  }
}

export function recordIngestionRun(
  connectorName: string,
  startedAt: string,
  rowsUpserted: number,
  status: ProvenanceStatus,
  sourceName: string,
  error?: string
): void {
  db.prepare(`
    INSERT INTO ingestion_runs (connector_name, started_at, finished_at, rows_upserted, status, source_name, error)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(connectorName, startedAt, new Date().toISOString(), rowsUpserted, status, sourceName, error ?? null);
}
