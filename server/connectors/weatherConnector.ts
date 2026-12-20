import { db, recordIngestionRun, type ProvenanceStatus } from '../db.ts';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    wind_speed_10m?: number;
    time?: string;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_sum?: number[];
    precipitation_probability_max?: number[];
    wind_speed_10m_max?: number[];
    et0_fao_evapotranspiration?: number[];
    relative_humidity_2m_mean?: number[];
  };
}

export async function syncWeatherFromOpenMeteo(): Promise<{
  status: ProvenanceStatus;
  rowsUpserted: number;
  sourceName: string;
  error?: string;
}> {
  const startedAt = new Date().toISOString();
  const sourceName = 'Open-Meteo Live Weather & FAO ET0 API';

  if (process.env.OPEN_METEO_ENABLED === 'false') {
    recordIngestionRun('weather', startedAt, 0, 'CACHED', sourceName, 'OPEN_METEO_ENABLED=false');
    return { status: 'CACHED', rowsUpserted: 0, sourceName };
  }

  const districts = db.prepare('SELECT id, lat, lng FROM districts').all() as Array<{ id: string; lat: number; lng: number }>;
  const upsert = db.prepare(`
    INSERT OR REPLACE INTO weather_observations
    (district_id, temp_c, temp_max_c, temp_min_c, humidity_pct, rain_mm, wind_kmh, eto_mm, forecast_json, observed_at, fetched_at, source_name, source_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'LIVE')
  `);

  let rowsUpserted = 0;
  let lastError: string | undefined;

  for (const d of districts) {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lng}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration,relative_humidity_2m_mean` +
      `&forecast_days=10&timezone=Asia%2FKolkata`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as OpenMeteoResponse;
      if (!json.daily?.time || json.daily.time.length === 0) throw new Error('Missing daily forecast array');

      const cur = json.current ?? {};
      const times = json.daily.time;
      const forecastDays = times.slice(0, 10).map((isoDate, i) => {
        const dt = new Date(`${isoDate}T00:00:00+05:30`);
        const tempMax = Math.round(json.daily?.temperature_2m_max?.[i] ?? cur.temperature_2m ?? 32);
        const tempMin = Math.round(json.daily?.temperature_2m_min?.[i] ?? tempMax - 8);
        const rh = Math.round(json.daily?.relative_humidity_2m_mean?.[i] ?? cur.relative_humidity_2m ?? 68);
        const rain = Math.round((json.daily?.precipitation_sum?.[i] ?? 0) * 10) / 10;
        const rainProb = Math.round(json.daily?.precipitation_probability_max?.[i] ?? (rain > 2 ? 65 : 15));
        const wind = Math.round(json.daily?.wind_speed_10m_max?.[i] ?? cur.wind_speed_10m ?? 10);
        const eto = Math.round((json.daily?.et0_fao_evapotranspiration?.[i] ?? 4.5) * 10) / 10;
        const leafWetnessHours = Math.max(1, Math.min(16, Math.round((rh - 48) * 0.24 + (rain > 1 ? 4 : 0))));

        return {
          dayIndex: i,
          dateLabel: dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          dayName: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAY_NAMES[dt.getDay()],
          tempMaxC: tempMax,
          tempMinC: tempMin,
          humidityPct: rh,
          rainMm: rain,
          rainProbPct: rainProb,
          windKmh: wind,
          etoMm: Math.max(2.2, eto),
          leafWetnessHours
        };
      });

      const fetchedAt = new Date().toISOString();
      upsert.run(
        d.id,
        Math.round((cur.temperature_2m ?? forecastDays[0].tempMaxC) * 10) / 10,
        forecastDays[0].tempMaxC,
        forecastDays[0].tempMinC,
        Math.round(cur.relative_humidity_2m ?? forecastDays[0].humidityPct),
        Math.round((cur.precipitation ?? forecastDays[0].rainMm) * 10) / 10,
        Math.round(cur.wind_speed_10m ?? forecastDays[0].windKmh),
        forecastDays[0].etoMm,
        JSON.stringify(forecastDays),
        cur.time ?? fetchedAt,
        fetchedAt,
        sourceName
      );
      rowsUpserted++;
    } catch (err: any) {
      lastError = err?.message ?? String(err);
    }
  }

  const existingCount = (db.prepare('SELECT COUNT(*) as c FROM weather_observations').get() as { c: number }).c;
  const finalStatus: ProvenanceStatus = rowsUpserted > 0 ? 'LIVE' : existingCount > 0 ? 'CACHED' : 'FALLBACK';
  recordIngestionRun('weather', startedAt, rowsUpserted, finalStatus, sourceName, lastError);
  return { status: finalStatus, rowsUpserted, sourceName, error: lastError };
}
