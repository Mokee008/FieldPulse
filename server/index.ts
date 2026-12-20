import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, initDatabase } from './db.ts';
import { syncWeatherFromOpenMeteo } from './connectors/weatherConnector.ts';
import { syncMandiFromDataGov } from './connectors/mandiConnector.ts';
import { syncGroundwaterFromWris } from './connectors/groundwaterConnector.ts';
import { syncFertilizerRates } from './connectors/fertilizerConnector.ts';
import { ingestCsvDataset } from './connectors/csvIngest.ts';

// Minimal .env loader (no dotenv dependency needed)
const __dirname = dirname(fileURLToPath(import.meta.url));
const envFile = resolve(__dirname, '..', '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}

initDatabase();

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '127.0.0.1';
const WEATHER_MIN = Number(process.env.WEATHER_REFRESH_MINUTES || 15);
const MANDI_MIN = Number(process.env.MANDI_REFRESH_MINUTES || 180);
const GW_MIN = Number(process.env.GROUNDWATER_REFRESH_MINUTES || 360);
const RATES_MIN = Number(process.env.RATES_REFRESH_MINUTES || 1440);

// Track SSE clients
const sseClients = new Set<ServerResponse>();

function broadcastSse(event: string, data: unknown): void {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function getSourcesStatus() {
  const connectors = [
    { id: 'weather', refreshMinutes: WEATHER_MIN, table: 'weather_observations', defaultSource: 'Open-Meteo Live Weather & FAO ET0 API' },
    { id: 'mandi', refreshMinutes: MANDI_MIN, table: 'mandi_prices', defaultSource: 'data.gov.in / Agmarknet' },
    { id: 'groundwater', refreshMinutes: GW_MIN, table: 'groundwater_readings', defaultSource: 'India-WRIS / TN PWD-WRD' },
    { id: 'fertilizers', refreshMinutes: RATES_MIN, table: 'fertilizer_rates', defaultSource: 'Dept. of Fertilizers GoI MRP' },
  ];

  return connectors.map(c => {
    const lastRun = db.prepare(
      'SELECT * FROM ingestion_runs WHERE connector_name = ? ORDER BY id DESC LIMIT 1'
    ).get(c.id);
    const rowStats = db.prepare(`SELECT COUNT(*) as cnt FROM ${c.table}`).get() as { cnt: number };
    const statusRow = db.prepare(`SELECT source_status, source_name FROM ${c.table} LIMIT 1`).get() as { source_status?: string; source_name?: string } | undefined;
    const effectiveStatus = statusRow?.source_status ?? lastRun?.status ?? 'FALLBACK';

    return {
      connector: c.id,
      status: effectiveStatus,
      sourceName: statusRow?.source_name ?? lastRun?.source_name ?? c.defaultSource,
      rowsCount: rowStats.cnt,
      lastSyncedAt: lastRun?.finished_at ?? null,
      refreshMinutes: c.refreshMinutes,
      lastError: lastRun?.error ?? null,
    };
  });
}

function getBootstrapPayload() {
  const weatherRows = db.prepare('SELECT * FROM weather_observations').all() as any[];
  const weatherByDistrict: Record<string, any> = {};
  for (const r of weatherRows) {
    weatherByDistrict[r.district_id] = {
      tempC: r.temp_c,
      humidityPct: r.humidity_pct,
      rainMm: r.rain_mm,
      windKmh: r.wind_kmh,
      etoMm: r.eto_mm,
      observedAt: r.observed_at,
      fetchedAt: r.fetched_at,
      sourceName: r.source_name,
      status: r.source_status,
      forecast: JSON.parse(r.forecast_json),
    };
  }

  return {
    serverTime: new Date().toISOString(),
    districts: db.prepare('SELECT * FROM districts').all(),
    crops: db.prepare('SELECT * FROM crops').all(),
    mandiPrices: db.prepare('SELECT * FROM mandi_prices').all(),
    fertilizerRates: db.prepare('SELECT * FROM fertilizer_rates').all(),
    groundwaterReadings: db.prepare('SELECT * FROM groundwater_readings').all(),
    weatherByDistrict,
    outbreakReports: db.prepare('SELECT * FROM outbreak_reports ORDER BY reported_at DESC').all().map((r: any) => ({
      id: r.id,
      districtId: r.district_id,
      cropId: r.crop_id,
      threatName: r.threat_name,
      locationNote: r.location_note,
      distanceKm: r.distance_km,
      severity: r.severity,
      status: r.status,
      reportedAt: r.reported_at,
    })),
    sources: getSourcesStatus(),
  };
}

async function runConnector(name: string) {
  let result;
  if (name === 'weather') result = await syncWeatherFromOpenMeteo();
  else if (name === 'mandi') result = await syncMandiFromDataGov();
  else if (name === 'groundwater') result = await syncGroundwaterFromWris();
  else if (name === 'fertilizers') result = await syncFertilizerRates();
  else if (name === 'all') {
    const [w, m, g, f] = await Promise.all([
      syncWeatherFromOpenMeteo(),
      syncMandiFromDataGov(),
      syncGroundwaterFromWris(),
      syncFertilizerRates(),
    ]);
    result = { weather: w, mandi: m, groundwater: g, fertilizers: f };
  } else {
    throw new Error(`Unknown connector: ${name}`);
  }
  broadcastSse('sync', { connector: name, at: new Date().toISOString(), sources: getSourcesStatus(), payload: getBootstrapPayload() });
  return result;
}

function sendJson(res: ServerResponse, code: number, data: unknown): void {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, reject) => {
    let body = '';
    req.on('data', (chunk: any) => {
      body += String(chunk);
      if (body.length > 5_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => resolveBody(body));
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const method = req.method || 'GET';
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = parsedUrl.pathname;

  try {
    // SSE Live Stream
    if (method === 'GET' && pathname === '/api/stream') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ at: new Date().toISOString() })}\n\n`);
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }

    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, time: new Date().toISOString(), sseClients: sseClients.size });
    }

    if (method === 'GET' && pathname === '/api/bootstrap') {
      return sendJson(res, 200, getBootstrapPayload());
    }

    if (method === 'GET' && pathname === '/api/sources/status') {
      return sendJson(res, 200, { sources: getSourcesStatus() });
    }

    if (method === 'GET' && pathname === '/api/mandi') {
      const dist = parsedUrl.searchParams.get('district');
      const crop = parsedUrl.searchParams.get('crop');
      let sql = 'SELECT * FROM mandi_prices WHERE 1=1';
      const args: any[] = [];
      if (dist) { sql += ' AND district_id = ?'; args.push(dist); }
      if (crop) { sql += ' AND crop_id = ?'; args.push(crop); }
      return sendJson(res, 200, { rows: db.prepare(sql).all(...args) });
    }

    if (method === 'GET' && pathname === '/api/weather') {
      const dist = parsedUrl.searchParams.get('district');
      const rows = dist
        ? db.prepare('SELECT * FROM weather_observations WHERE district_id = ?').all(dist)
        : db.prepare('SELECT * FROM weather_observations').all();
      return sendJson(res, 200, { rows });
    }

    if (method === 'GET' && pathname === '/api/groundwater') {
      const dist = parsedUrl.searchParams.get('district');
      const rows = dist
        ? db.prepare('SELECT * FROM groundwater_readings WHERE district_id = ?').all(dist)
        : db.prepare('SELECT * FROM groundwater_readings').all();
      return sendJson(res, 200, { rows });
    }

    if (method === 'GET' && pathname === '/api/fertilizers') {
      return sendJson(res, 200, { rows: db.prepare('SELECT * FROM fertilizer_rates').all() });
    }

    if (method === 'POST' && pathname.startsWith('/api/sync/')) {
      const connector = pathname.replace('/api/sync/', '');
      const result = await runConnector(connector);
      return sendJson(res, 200, { ok: true, result, sources: getSourcesStatus() });
    }

    if (method === 'POST' && pathname.startsWith('/api/admin/upload/')) {
      const dataset = pathname.replace('/api/admin/upload/', '');
      const raw = await readBody(req);
      const parsed = raw.trim().startsWith('{') ? JSON.parse(raw) : { csv: raw };
      const outcome = ingestCsvDataset(dataset, String(parsed.csv || ''));
      broadcastSse('upload', { dataset, outcome, payload: getBootstrapPayload() });
      return sendJson(res, 200, { ok: true, ...outcome });
    }

    if (method === 'POST' && pathname === '/api/outbreaks') {
      const body = JSON.parse(await readBody(req));
      const id = `rep-${Date.now()}`;
      const reportedAt = new Date().toISOString();
      db.prepare(`
        INSERT INTO outbreak_reports (id, district_id, crop_id, threat_name, location_note, distance_km, severity, status, reported_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'New', ?)
      `).run(
        id,
        String(body.districtId || 'thanjavur'),
        String(body.cropId || 'paddy'),
        String(body.threatName || 'Unknown'),
        String(body.locationNote || ''),
        Number(body.distanceKm) || 2.5,
        String(body.severity || 'Watch'),
        reportedAt
      );
      const created = { id, ...body, status: 'New', reportedAt };
      broadcastSse('outbreak', { action: 'create', report: created });
      return sendJson(res, 201, { ok: true, report: created });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/outbreaks/')) {
      const id = pathname.replace('/api/outbreaks/', '');
      const body = JSON.parse(await readBody(req));
      db.prepare('UPDATE outbreak_reports SET status = ? WHERE id = ?').run(String(body.status || 'Under Review'), id);
      broadcastSse('outbreak', { action: 'update', id, status: body.status });
      return sendJson(res, 200, { ok: true, id, status: body.status });
    }

    return sendJson(res, 404, { error: 'Route not found' });
  } catch (err: any) {
    return sendJson(res, 500, { error: err?.message ?? String(err) });
  }
});

// Schedule real-world refresh cadences (never fake random updates)
setInterval(() => { void runConnector('weather'); }, WEATHER_MIN * 60_000);
setInterval(() => { void runConnector('mandi'); }, MANDI_MIN * 60_000);
setInterval(() => { void runConnector('groundwater'); }, GW_MIN * 60_000);
setInterval(() => { void runConnector('fertilizers'); }, RATES_MIN * 60_000);
setInterval(() => broadcastSse('heartbeat', { at: new Date().toISOString() }), 30_000);

server.listen(PORT, HOST, () => {
  console.log(`FieldPulse Live Data Server listening on http://${HOST}:${PORT}`);
  // Initial non-blocking ingestion attempt on startup
  void runConnector('all');
});
