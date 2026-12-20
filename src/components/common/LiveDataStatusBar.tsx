import React, { useState } from 'react';
import { RefreshCw, ChevronDown, ChevronUp, Radio, Database } from 'lucide-react';
import { tr } from '../../i18n/index.ts';
import type { ProvenanceStatus, SourceStatusItem } from '../../services/liveDataClient.ts';
import type { Language } from '../../types/fieldpulse.ts';

interface LiveDataStatusBarProps {
  language: Language;
  sseConnected: boolean;
  serverReachable: boolean;
  sources: SourceStatusItem[];
  isSyncing: boolean;
  onRefreshAll: () => void;
}

const BADGE_STYLE: Record<ProvenanceStatus, string> = {
  LIVE: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  MANUAL: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  CACHED: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  FALLBACK: 'bg-terra-500/25 text-harvest-200 border-harvest-300/40',
};

export const LiveDataStatusBar: React.FC<LiveDataStatusBarProps> = ({
  language,
  sseConnected,
  serverReachable,
  sources,
  isSyncing,
  onRefreshAll,
}) => {
  const [open, setOpen] = useState(false);

  const badgeLabel = (s: ProvenanceStatus) => {
    if (s === 'LIVE') return tr(language, 'data.live');
    if (s === 'MANUAL') return tr(language, 'data.manual');
    if (s === 'CACHED') return tr(language, 'data.cached');
    return tr(language, 'data.fallback');
  };

  const connectorLabel = (c: string) => {
    if (c === 'weather') return tr(language, 'data.sourceWeather');
    if (c === 'mandi') return tr(language, 'data.sourceMandi');
    if (c === 'groundwater') return tr(language, 'data.sourceGroundwater');
    return tr(language, 'data.sourceFertilizers');
  };

  const fmtTime = (iso: string | null) => {
    if (!iso) return tr(language, 'common.none');
    try {
      return new Date(iso).toLocaleTimeString(language === 'ta' ? 'ta-IN' : 'en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="bg-[#1f3322] text-parchment-50 border-b border-leaf-900 text-xs relative z-30">
      <div className="max-w-6xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 font-semibold text-parchment-100">
            <Radio className={`w-3.5 h-3.5 ${sseConnected ? 'text-emerald-400 animate-pulse' : 'text-harvest-300'}`} />
            <span>{tr(language, 'data.stripTitle')}</span>
          </span>

          <span className="hidden sm:inline text-[11px] text-leaf-100/80">
            {serverReachable
              ? sseConnected
                ? tr(language, 'data.sseConnected')
                : tr(language, 'data.sseReconnecting')
              : tr(language, 'data.offlineClient')}
          </span>

          <div className="hidden lg:flex items-center gap-1.5">
            {sources.map(src => (
              <span
                key={src.connector}
                className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold ${BADGE_STYLE[src.status]}`}
                title={`${src.sourceName}${src.lastError ? ` — ${src.lastError}` : ''}`}
              >
                {connectorLabel(src.connector)}: {badgeLabel(src.status)}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onRefreshAll}
            disabled={isSyncing}
            className="tap-spring px-2.5 py-1 rounded-lg bg-leaf-600 hover:bg-leaf-500 text-white font-semibold text-[11px] inline-flex items-center gap-1 disabled:opacity-60"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? tr(language, 'data.refreshing') : tr(language, 'data.refreshNow')}</span>
          </button>

          <button
            onClick={() => setOpen(o => !o)}
            className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-parchment-100 text-[11px] font-medium inline-flex items-center gap-1"
          >
            <Database className="w-3 h-3" />
            <span>{open ? tr(language, 'data.hideDetails') : tr(language, 'data.details')}</span>
            {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-[#172719] px-4 py-3">
          <div className="max-w-6xl mx-auto space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {sources.map(src => (
                <div key={src.connector} className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-parchment-50">{connectorLabel(src.connector)}</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold ${BADGE_STYLE[src.status]}`}>
                      {badgeLabel(src.status)}
                    </span>
                  </div>
                  <div className="text-[10px] text-parchment-200/80 truncate" title={src.sourceName}>{src.sourceName}</div>
                  <div className="flex items-center justify-between text-[10px] text-leaf-200/80 font-mono">
                    <span>{tr(language, 'data.lastSynced', { time: fmtTime(src.lastSyncedAt) })}</span>
                    <span>{tr(language, 'data.rowsCount', { count: src.rowsCount })}</span>
                  </div>
                  <div className="text-[10px] text-parchment-300/75">
                    {tr(language, 'data.nextRun', { mins: src.refreshMinutes })}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-leaf-100/70">{tr(language, 'data.updatedHint')}</p>
          </div>
        </div>
      )}
    </div>
  );
};
