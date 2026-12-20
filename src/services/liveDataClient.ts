// FieldPulse Live Data Client
// Connects to the backend REST API + Server-Sent Events (/api/stream) with offline localStorage caching.

import type { OutbreakReport, WeatherDay } from '../types/fieldpulse.ts';

export type ProvenanceStatus = 'LIVE' | 'CACHED' | 'MANUAL' | 'FALLBACK';

export interface SourceStatusItem {
  connector: string;
  status: ProvenanceStatus;
  sourceName: string;
  rowsCount: number;
  lastSyncedAt: string | null;
  refreshMinutes: number;
  lastError: string | null;
}

export interface LiveMandiRow {
  id: string;
  district_id: string;
  market_name: string;
  crop_id: string;
  variety: string;
  min_price_qtl: number;
  modal_price_qtl: number;
  max_price_qtl: number;
  arrivals_tonnes: number;
  price_date: string;
  fetched_at: string;
  source_name: string;
  source_status: ProvenanceStatus;
}

export interface LiveFertilizerRow {
  id: string;
  code: string;
  name_en: string;
  name_ta: string;
  bag_weight_kg: number;
  subsidized_price_inr: number;
  effective_from: string;
  updated_at: string;
  source_name: string;
  source_status: ProvenanceStatus;
}

export interface LiveGroundwaterRow {
  district_id: string;
  station_id: string;
  depth_mbgl: number;
  extraction_stage_pct: number;
  cgwb_category: 'Safe' | 'Semi-Critical' | 'Critical' | 'Over-Exploited';
  reading_date: string;
  fetched_at: string;
  source_name: string;
  source_status: ProvenanceStatus;
}

export interface LiveWeatherEntry {
  tempC: number;
  humidityPct: number;
  rainMm: number;
  windKmh: number;
  etoMm: number;
  observedAt: string;
  fetchedAt: string;
  sourceName: string;
  status: ProvenanceStatus;
  forecast: WeatherDay[];
}

export interface LiveBootstrapPayload {
  serverTime: string;
  mandiPrices: LiveMandiRow[];
  fertilizerRates: LiveFertilizerRow[];
  groundwaterReadings: LiveGroundwaterRow[];
  weatherByDistrict: Record<string, LiveWeatherEntry>;
  outbreakReports: OutbreakReport[];
  sources: SourceStatusItem[];
}

const CACHE_KEY = 'fieldpulse_live_cache_v1';

export function loadCachedLivePayload(): LiveBootstrapPayload | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as LiveBootstrapPayload) : null;
  } catch {
    return null;
  }
}

export function saveCachedLivePayload(payload: LiveBootstrapPayload): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota
  }
}

export async function fetchBootstrap(): Promise<LiveBootstrapPayload> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch('/api/bootstrap', { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as LiveBootstrapPayload;
    saveCachedLivePayload(data);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function triggerServerSync(connector: string): Promise<SourceStatusItem[]> {
  const res = await fetch(`/api/sync/${encodeURIComponent(connector)}`, { method: 'POST' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { sources: SourceStatusItem[] };
  return data.sources;
}

export async function uploadCsvToServer(
  dataset: 'mandi' | 'groundwater' | 'fertilizers',
  csv: string
): Promise<{ rowsUpserted: number; sourceName: string }> {
  const res = await fetch(`/api/admin/upload/${encodeURIComponent(dataset)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csv }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function postOutbreakReport(
  report: Omit<OutbreakReport, 'id' | 'reportedAt' | 'status'>
): Promise<OutbreakReport> {
  const res = await fetch('/api/outbreaks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data.report;
}

export async function patchOutbreakReport(id: string, status: OutbreakReport['status']): Promise<void> {
  const res = await fetch(`/api/outbreaks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

/**
 * Subscribe to SSE `/api/stream` with automatic exponential backoff reconnect.
 */
export function subscribeLiveStream(handlers: {
  onStatus: (connected: boolean) => void;
  onSync: (payload: LiveBootstrapPayload) => void;
  onOutbreak: () => void;
}): () => void {
  let closed = false;
  let retryMs = 1500;
  let es: EventSource | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const connect = () => {
    if (closed) return;
    try {
      es = new EventSource('/api/stream');
      es.addEventListener('connected', () => {
        retryMs = 1500;
        handlers.onStatus(true);
      });
      es.addEventListener('sync', (ev: MessageEvent) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.payload) {
            saveCachedLivePayload(msg.payload);
            handlers.onSync(msg.payload);
          }
        } catch {
          // ignore malformed event
        }
      });
      es.addEventListener('upload', (ev: MessageEvent) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.payload) {
            saveCachedLivePayload(msg.payload);
            handlers.onSync(msg.payload);
          }
        } catch {
          // ignore
        }
      });
      es.addEventListener('outbreak', () => {
        handlers.onOutbreak();
      });
      es.onerror = () => {
        handlers.onStatus(false);
        es?.close();
        if (!closed) {
          timer = setTimeout(connect, retryMs);
          retryMs = Math.min(30_000, retryMs * 2);
        }
      };
    } catch {
      handlers.onStatus(false);
      if (!closed) {
        timer = setTimeout(connect, retryMs);
        retryMs = Math.min(30_000, retryMs * 2);
      }
    }
  };

  connect();
  return () => {
    closed = true;
    if (timer) clearTimeout(timer);
    es?.close();
  };
}
