import { db, recordIngestionRun, type ProvenanceStatus } from '../db.ts';

export async function syncGroundwaterFromWris(): Promise<{
  status: ProvenanceStatus;
  rowsUpserted: number;
  sourceName: string;
  error?: string;
}> {
  const startedAt = new Date().toISOString();
  const endpoint = process.env.WRIS_API_ENDPOINT?.trim();
  const sourceName = 'India-WRIS / TN PWD-WRD Groundwater Feed';

  if (!endpoint) {
    recordIngestionRun(
      'groundwater',
      startedAt,
      0,
      'FALLBACK',
      sourceName,
      'WRIS_API_ENDPOINT not configured — use Officer CSV upload or baseline.'
    );
    return { status: 'FALLBACK', rowsUpserted: 0, sourceName, error: 'WRIS_API_ENDPOINT not set' };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as Array<{
      district_id: string;
      station_id?: string;
      depth_mbgl: number;
      extraction_stage_pct?: number;
      cgwb_category?: string;
      reading_date?: string;
    }>;

    const upsert = db.prepare(`
      INSERT OR REPLACE INTO groundwater_readings
      (district_id, station_id, depth_mbgl, extraction_stage_pct, cgwb_category, reading_date, fetched_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'LIVE')
    `);
    const now = new Date().toISOString();
    let count = 0;

    for (const r of Array.isArray(payload) ? payload : []) {
      if (!r.district_id || !Number.isFinite(r.depth_mbgl)) continue;
      const stage = r.extraction_stage_pct ?? 80;
      const cat = r.cgwb_category ?? (stage > 100 ? 'Over-Exploited' : stage > 90 ? 'Critical' : stage > 70 ? 'Semi-Critical' : 'Safe');
      upsert.run(
        r.district_id.toLowerCase(),
        r.station_id ?? `TN-WRD-${r.district_id.toUpperCase()}`,
        r.depth_mbgl,
        stage,
        cat,
        r.reading_date ?? now.split('T')[0],
        now,
        sourceName
      );
      count++;
    }

    const status: ProvenanceStatus = count > 0 ? 'LIVE' : 'CACHED';
    recordIngestionRun('groundwater', startedAt, count, status, sourceName);
    return { status, rowsUpserted: count, sourceName };
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    recordIngestionRun('groundwater', startedAt, 0, 'CACHED', sourceName, msg);
    return { status: 'CACHED', rowsUpserted: 0, sourceName, error: msg };
  }
}
