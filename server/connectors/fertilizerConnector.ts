import { db, recordIngestionRun, type ProvenanceStatus } from '../db.ts';

export async function syncFertilizerRates(): Promise<{
  status: ProvenanceStatus;
  rowsUpserted: number;
  sourceName: string;
  error?: string;
}> {
  const startedAt = new Date().toISOString();
  const endpoint = process.env.FERTILIZER_FEED_ENDPOINT?.trim();
  const sourceName = 'Dept. of Fertilizers GoI MRP Schedule';

  if (!endpoint) {
    recordIngestionRun(
      'fertilizers',
      startedAt,
      0,
      'FALLBACK',
      sourceName,
      'No live feed URL set — MRP updates via official GoI notifications or CSV upload.'
    );
    return { status: 'FALLBACK', rowsUpserted: 0, sourceName, error: 'FERTILIZER_FEED_ENDPOINT not set' };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as Array<{
      code: string;
      name_en?: string;
      name_ta?: string;
      bag_weight_kg?: number;
      subsidized_price_inr: number;
      effective_from?: string;
    }>;

    const upsert = db.prepare(`
      INSERT OR REPLACE INTO fertilizer_rates
      (id, code, name_en, name_ta, bag_weight_kg, subsidized_price_inr, effective_from, updated_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'LIVE')
    `);
    const now = new Date().toISOString();
    let count = 0;

    for (const r of Array.isArray(payload) ? payload : []) {
      if (!r.code || !Number.isFinite(r.subsidized_price_inr)) continue;
      const code = r.code.toUpperCase();
      upsert.run(
        code.toLowerCase(),
        code,
        r.name_en ?? code,
        r.name_ta ?? code,
        r.bag_weight_kg ?? 50,
        r.subsidized_price_inr,
        r.effective_from ?? now.split('T')[0],
        now,
        sourceName
      );
      count++;
    }

    const status: ProvenanceStatus = count > 0 ? 'LIVE' : 'CACHED';
    recordIngestionRun('fertilizers', startedAt, count, status, sourceName);
    return { status, rowsUpserted: count, sourceName };
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    recordIngestionRun('fertilizers', startedAt, 0, 'CACHED', sourceName, msg);
    return { status: 'CACHED', rowsUpserted: 0, sourceName, error: msg };
  }
}
