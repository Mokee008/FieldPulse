import { db, recordIngestionRun } from '../db.ts';

function parseCsvLines(csvText: string): Array<Record<string, string>> {
  const lines = csvText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  if (lines.length < 2) throw new Error('CSV must contain a header row and at least one data row.');

  const splitRow = (line: string) =>
    line.split(',').map(cell => cell.trim().replace(/^"|"$/g, ''));

  const headers = splitRow(lines[0]).map(h => h.toLowerCase());
  return lines.slice(1).map(line => {
    const vals = splitRow(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = vals[i] ?? '';
    });
    return row;
  });
}

function classifyCgwb(stage: number): 'Safe' | 'Semi-Critical' | 'Critical' | 'Over-Exploited' {
  if (stage > 100) return 'Over-Exploited';
  if (stage > 90) return 'Critical';
  if (stage > 70) return 'Semi-Critical';
  return 'Safe';
}

export function ingestCsvDataset(dataset: string, csvText: string): { rowsUpserted: number; sourceName: string } {
  const startedAt = new Date().toISOString();
  const rows = parseCsvLines(csvText);
  const now = new Date().toISOString();
  const todayDate = now.split('T')[0];
  let count = 0;

  if (dataset === 'mandi') {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO mandi_prices
      (id, district_id, market_name, crop_id, variety, min_price_qtl, modal_price_qtl, max_price_qtl, arrivals_tonnes, price_date, fetched_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MANUAL')
    `);
    for (const r of rows) {
      const districtId = (r.district_id || r.district || '').toLowerCase();
      const cropId = (r.crop_id || r.crop || '').toLowerCase();
      const modal = Number(r.modal_price_qtl || r.price_qtl || 0);
      if (!districtId || !cropId || !Number.isFinite(modal) || modal <= 0) continue;
      const min = Number(r.min_price_qtl) || Math.round(modal * 0.95);
      const max = Number(r.max_price_qtl) || Math.round(modal * 1.05);
      const arrivals = Number(r.arrivals_tonnes) || 0;
      stmt.run(
        `${districtId}:${cropId}`,
        districtId,
        r.market_name || `${districtId} Regulated Market`,
        cropId,
        r.variety || 'FAQ',
        min,
        modal,
        max,
        arrivals,
        r.price_date || todayDate,
        now,
        r.source_name || 'Officer Uploaded TN Agmarknet CSV'
      );
      count++;
    }
    recordIngestionRun('mandi', startedAt, count, 'MANUAL', 'Officer CSV Upload');
    return { rowsUpserted: count, sourceName: 'Officer Uploaded TN Agmarknet CSV' };
  }

  if (dataset === 'groundwater') {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO groundwater_readings
      (district_id, station_id, depth_mbgl, extraction_stage_pct, cgwb_category, reading_date, fetched_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'MANUAL')
    `);
    const distUpdate = db.prepare(`
      UPDATE districts SET extraction_stage_pct = ?, cgwb_category = ?, updated_at = ?, source_name = ?, source_status = 'MANUAL'
      WHERE id = ?
    `);
    for (const r of rows) {
      const districtId = (r.district_id || r.district || '').toLowerCase();
      const depth = Number(r.depth_mbgl);
      const stage = Number(r.extraction_stage_pct);
      if (!districtId || !Number.isFinite(depth) || depth <= 0) continue;
      const safeStage = Number.isFinite(stage) && stage > 0 ? stage : 80;
      const category = r.cgwb_category || classifyCgwb(safeStage);
      stmt.run(
        districtId,
        r.station_id || `TN-PWD-${districtId.toUpperCase()}`,
        depth,
        safeStage,
        category,
        r.reading_date || todayDate,
        now,
        r.source_name || 'Officer Uploaded TN PWD/WRD Bulletin CSV'
      );
      distUpdate.run(safeStage, category, now, 'Officer Uploaded TN PWD/WRD Bulletin CSV', districtId);
      count++;
    }
    recordIngestionRun('groundwater', startedAt, count, 'MANUAL', 'Officer CSV Upload');
    return { rowsUpserted: count, sourceName: 'Officer Uploaded TN PWD/WRD Bulletin CSV' };
  }

  if (dataset === 'fertilizers') {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO fertilizer_rates
      (id, code, name_en, name_ta, bag_weight_kg, subsidized_price_inr, effective_from, updated_at, source_name, source_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'MANUAL')
    `);
    for (const r of rows) {
      const code = (r.code || '').toUpperCase();
      const price = Number(r.subsidized_price_inr || r.price_inr);
      if (!code || !Number.isFinite(price) || price <= 0) continue;
      const id = code.toLowerCase();
      const existing = db.prepare('SELECT name_en, name_ta, bag_weight_kg FROM fertilizer_rates WHERE id = ?').get(id);
      stmt.run(
        id,
        code,
        r.name_en || existing?.name_en || code,
        r.name_ta || existing?.name_ta || code,
        Number(r.bag_weight_kg) || existing?.bag_weight_kg || 50,
        price,
        r.effective_from || todayDate,
        now,
        r.source_name || 'Officer Uploaded Fertilizer MRP Circular'
      );
      count++;
    }
    recordIngestionRun('fertilizers', startedAt, count, 'MANUAL', 'Officer CSV Upload');
    return { rowsUpserted: count, sourceName: 'Officer Uploaded Fertilizer MRP Circular' };
  }

  throw new Error(`Unsupported dataset "${dataset}". Use mandi, groundwater, or fertilizers.`);
}
