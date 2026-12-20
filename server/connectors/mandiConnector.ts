import { db, recordIngestionRun, type ProvenanceStatus } from '../db.ts';

const COMMODITY_MAP: Array<{ match: string; cropId: string }> = [
  { match: 'paddy', cropId: 'paddy' },
  { match: 'rice', cropId: 'paddy' },
  { match: 'cotton', cropId: 'cotton' },
  { match: 'sugarcane', cropId: 'sugarcane' },
  { match: 'groundnut', cropId: 'groundnut' },
  { match: 'maize', cropId: 'maize' },
  { match: 'banana', cropId: 'banana' },
  { match: 'tomato', cropId: 'tomato' },
  { match: 'ragi', cropId: 'ragi' },
  { match: 'finger millet', cropId: 'ragi' },
];

function mapCropId(commodity: string): string | null {
  const lower = commodity.toLowerCase();
  return COMMODITY_MAP.find(m => lower.includes(m.match))?.cropId ?? null;
}

export async function syncMandiFromDataGov(): Promise<{
  status: ProvenanceStatus;
  rowsUpserted: number;
  sourceName: string;
  error?: string;
}> {
  const startedAt = new Date().toISOString();
  const sourceName = 'data.gov.in / Agmarknet (Tamil Nadu APMC)';
  const apiKey = process.env.DATA_GOV_API_KEY?.trim();
  const resourceId = process.env.AGMARKNET_RESOURCE_ID?.trim() || '9ef84268-d588-465a-a308-a864a43d0070';

  if (!apiKey) {
    recordIngestionRun(
      'mandi',
      startedAt,
      0,
      'FALLBACK',
      sourceName,
      'DATA_GOV_API_KEY not configured — serving baseline/CSV rows honestly.'
    );
    return {
      status: 'FALLBACK',
      rowsUpserted: 0,
      sourceName,
      error: 'DATA_GOV_API_KEY not set'
    };
  }

  const url =
    `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}` +
    `?api-key=${encodeURIComponent(apiKey)}&format=json&limit=250&filters%5Bstate%5D=Tamil%20Nadu`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { records?: Array<Record<string, string>> };
    const records = json.records ?? [];

    const districtRows = db.prepare('SELECT id, name_en FROM districts').all() as Array<{ id: string; name_en: string }>;
    const upsert = db.prepare(`
      INSERT OR REPLACE INTO mandi_prices
      (id, district_id, market_name, crop_id, variety, min_price_qtl, modal_price_qtl, max_price_qtl, arrivals_tonnes, price_date, fetched_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'LIVE')
    `);

    const now = new Date().toISOString();
    let count = 0;

    for (const r of records) {
      const distName = (r.district || '').toLowerCase();
      const matchedDist = districtRows.find(d => distName.includes(d.name_en.toLowerCase()));
      const cropId = mapCropId(r.commodity || '');
      const modal = Number(r.modal_price);
      if (!matchedDist || !cropId || !Number.isFinite(modal) || modal <= 0) continue;

      upsert.run(
        `${matchedDist.id}:${cropId}`,
        matchedDist.id,
        r.market || `${matchedDist.name_en} Market`,
        cropId,
        r.variety || 'FAQ',
        Number(r.min_price) || modal,
        modal,
        Number(r.max_price) || modal,
        Number(r.arrivals_in_qtl ? Number(r.arrivals_in_qtl) / 10 : 0),
        r.arrival_date || now.split('T')[0],
        now,
        sourceName
      );
      count++;
    }

    const status: ProvenanceStatus = count > 0 ? 'LIVE' : 'CACHED';
    recordIngestionRun('mandi', startedAt, count, status, sourceName);
    return { status, rowsUpserted: count, sourceName };
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    recordIngestionRun('mandi', startedAt, 0, 'CACHED', sourceName, msg);
    return { status: 'CACHED', rowsUpserted: 0, sourceName, error: msg };
  }
}
