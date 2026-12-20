import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildTenDayForecast,
  DISEASE_CATALOG,
  getCrop,
  getDistrict,
  getSeason,
  getSoil,
} from './data/agronomyData.ts';
import {
  INITIAL_DEMO_PLOTS,
  INITIAL_INSURANCE_EVENTS,
  INITIAL_OUTBREAK_REPORTS,
} from './data/sampleData.ts';
import { tr, type TranslationKey } from './i18n/index.ts';
import {
  fetchBootstrap,
  loadCachedLivePayload,
  patchOutbreakReport,
  postOutbreakReport,
  subscribeLiveStream,
  triggerServerSync,
  type LiveBootstrapPayload,
  type LiveGroundwaterRow,
  type SourceStatusItem,
} from './services/liveDataClient.ts';
import { computePhenology, evaluateCropHealth } from './engine/cropHealth.ts';
import { evaluateSprayWindow, forecastDiseaseRisks } from './engine/diseaseRisk.ts';
import { computeFarmEconomics, computeYieldGap } from './engine/economics.ts';
import {
  computeIrrigationPlan,
  computeNutrientPlan,
  computeResourceSavings,
} from './engine/resources.ts';
import type {
  AppScreen,
  FarmPlot,
  InsuranceEventLog,
  Language,
  OutbreakReport,
  UserRole,
} from './types/fieldpulse.ts';
import { AppShell } from './components/common/AppShell.tsx';
import { LiveDataStatusBar } from './components/common/LiveDataStatusBar.tsx';
import { SeasonalBackdrop } from './components/visuals/SeasonalBackdrop.tsx';
import { TodayHomeView } from './components/home/TodayHomeView.tsx';
import { DiseaseShieldView } from './components/disease/DiseaseShieldView.tsx';
import { ResourcesScheduleView } from './components/resources/ResourcesScheduleView.tsx';
import { YieldEconomicsView } from './components/economics/YieldEconomicsView.tsx';
import { ExtensionOfficerView } from './components/officer/ExtensionOfficerView.tsx';

const STORAGE_KEY = 'fieldpulse_state_v2';
const LANG_KEY = 'fieldpulse_lang_v1';

const DEFAULT_SOURCES: SourceStatusItem[] = [
  { connector: 'weather', status: 'FALLBACK', sourceName: 'Open-Meteo (start server for live)', rowsCount: 0, lastSyncedAt: null, refreshMinutes: 15, lastError: null },
  { connector: 'mandi', status: 'FALLBACK', sourceName: 'data.gov.in / Agmarknet', rowsCount: 0, lastSyncedAt: null, refreshMinutes: 180, lastError: null },
  { connector: 'groundwater', status: 'FALLBACK', sourceName: 'India-WRIS / TN PWD-WRD', rowsCount: 0, lastSyncedAt: null, refreshMinutes: 360, lastError: null },
  { connector: 'fertilizers', status: 'FALLBACK', sourceName: 'Dept. of Fertilizers GoI MRP', rowsCount: 0, lastSyncedAt: null, refreshMinutes: 1440, lastError: null },
];

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        plots: INITIAL_DEMO_PLOTS,
        outbreaks: INITIAL_OUTBREAK_REPORTS,
        insuranceLogs: INITIAL_INSURANCE_EVENTS,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      plots: Array.isArray(parsed.plots) && parsed.plots.length > 0 ? parsed.plots : INITIAL_DEMO_PLOTS,
      outbreaks: Array.isArray(parsed.outbreaks) ? parsed.outbreaks : INITIAL_OUTBREAK_REPORTS,
      insuranceLogs: Array.isArray(parsed.insuranceLogs) ? parsed.insuranceLogs : INITIAL_INSURANCE_EVENTS,
    };
  } catch {
    return {
      plots: INITIAL_DEMO_PLOTS,
      outbreaks: INITIAL_OUTBREAK_REPORTS,
      insuranceLogs: INITIAL_INSURANCE_EVENTS,
    };
  }
}

export const App: React.FC = () => {
  const initial = useMemo(() => loadPersistedState(), []);
  const [plots, setPlots] = useState<FarmPlot[]>(initial.plots);
  const [activePlotId, setActivePlotId] = useState<string>(initial.plots[0].id);
  const [outbreaks, setOutbreaks] = useState<OutbreakReport[]>(initial.outbreaks);
  const [insuranceLogs, setInsuranceLogs] = useState<InsuranceEventLog[]>(initial.insuranceLogs);
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem(LANG_KEY) === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });
  const [role, setRole] = useState<UserRole>('farmer');
  const [screen, setScreen] = useState<AppScreen>('home');
  const [isIrrigating, setIsIrrigating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [lastSavedLabel, setLastSavedLabel] = useState<string>('—');

  // Live backend pipeline state
  const [livePayload, setLivePayload] = useState<LiveBootstrapPayload | null>(() => loadCachedLivePayload());
  const [serverReachable, setServerReachable] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  // Persist user language
  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  // Persist plots / offline data
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ plots, outbreaks, insuranceLogs }));
      setLastSavedLabel(
        new Date().toLocaleTimeString(language === 'ta' ? 'ta-IN' : 'en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    } catch {
      // ignore
    }
  }, [plots, outbreaks, insuranceLogs, language]);

  const loadFromServer = useCallback(async () => {
    try {
      const payload = await fetchBootstrap();
      setLivePayload(payload);
      setServerReachable(true);
      if (Array.isArray(payload.outbreakReports) && payload.outbreakReports.length > 0) {
        setOutbreaks(payload.outbreakReports);
      }
    } catch {
      setServerReachable(false);
    }
  }, []);

  // Initial fetch + SSE live stream subscription
  useEffect(() => {
    void loadFromServer();
    const unsub = subscribeLiveStream({
      onStatus: connected => {
        setSseConnected(connected);
        if (connected) setServerReachable(true);
      },
      onSync: payload => {
        setLivePayload(payload);
        setServerReachable(true);
        if (Array.isArray(payload.outbreakReports)) setOutbreaks(payload.outbreakReports);
      },
      onOutbreak: () => {
        void loadFromServer();
      },
    });
    return unsub;
  }, [loadFromServer]);

  const handleRefreshAll = async () => {
    setIsSyncing(true);
    try {
      await triggerServerSync('all');
      await loadFromServer();
      showToast(tr(language, 'toast.syncOk', { connector: tr(language, 'data.stripTitle') }));
    } catch {
      setServerReachable(false);
      showToast(tr(language, 'toast.syncOffline'));
    } finally {
      setIsSyncing(false);
    }
  };

  // Lookup live overrides by district/crop
  const groundwaterByDistrict = useMemo(() => {
    const map: Record<string, LiveGroundwaterRow> = {};
    for (const r of livePayload?.groundwaterReadings ?? []) map[r.district_id] = r;
    return map;
  }, [livePayload]);

  const activePlot = plots.find(p => p.id === activePlotId) ?? plots[0];
  const crop = getCrop(activePlot.cropId);
  const baseDistrict = getDistrict(activePlot.districtId);
  const season = getSeason(activePlot.seasonId);
  const soil = getSoil(activePlot.soilId);

  const liveGw = groundwaterByDistrict[activePlot.districtId];
  const district = useMemo(
    () =>
      liveGw
        ? {
            ...baseDistrict,
            waterTableMbgl: liveGw.depth_mbgl,
            extractionStagePercent: liveGw.extraction_stage_pct,
            cgwbCategory: liveGw.cgwb_category,
          }
        : baseDistrict,
    [baseDistrict, liveGw]
  );

  // Prefer live Open-Meteo 10-day forecast when available; fall back cleanly to baseline
  const forecast = useMemo(() => {
    const liveW = livePayload?.weatherByDistrict?.[activePlot.districtId];
    if (liveW && Array.isArray(liveW.forecast) && liveW.forecast.length >= 7) {
      return liveW.forecast;
    }
    return buildTenDayForecast(district, season);
  }, [livePayload, activePlot.districtId, district, season]);

  const liveMandiRow = useMemo(
    () => livePayload?.mandiPrices?.find(r => r.district_id === activePlot.districtId && r.crop_id === activePlot.cropId),
    [livePayload, activePlot.districtId, activePlot.cropId]
  );

  // If farmer hasn't manually overridden price, feed live mandi modal price (₹/qtl × 10 = ₹/tonne)
  const effectivePlot = useMemo<FarmPlot>(() => {
    if (activePlot.marketPriceOverride !== undefined || !liveMandiRow) return activePlot;
    return { ...activePlot, marketPriceOverride: Math.round(liveMandiRow.modal_price_qtl * 10) };
  }, [activePlot, liveMandiRow]);

  const phenology = useMemo(() => computePhenology(crop, effectivePlot.sowingDate), [crop, effectivePlot.sowingDate]);
  const irrigation = useMemo(
    () => computeIrrigationPlan(crop, district, soil, effectivePlot, phenology.kcCurrent, forecast),
    [crop, district, soil, effectivePlot, phenology.kcCurrent, forecast]
  );

  const neighborThreats = useMemo(
    () => outbreaks.filter(r => r.districtId === effectivePlot.districtId && r.cropId === effectivePlot.cropId).map(r => r.threatName),
    [outbreaks, effectivePlot.districtId, effectivePlot.cropId]
  );

  const diseaseRisks = useMemo(
    () => forecastDiseaseRisks(DISEASE_CATALOG, effectivePlot, phenology.stageId, forecast, irrigation.waterAdequacyPct > 112, neighborThreats),
    [effectivePlot, phenology.stageId, forecast, irrigation.waterAdequacyPct, neighborThreats]
  );

  const sprayWindow = useMemo(() => evaluateSprayWindow(forecast), [forecast]);
  const topRisk = diseaseRisks[0];

  const health = useMemo(
    () => evaluateCropHealth(crop, effectivePlot, irrigation.waterAdequacyPct, forecast[0], topRisk?.riskScore ?? 15),
    [crop, effectivePlot, irrigation.waterAdequacyPct, forecast, topRisk]
  );

  const nutrient = useMemo(
    () => computeNutrientPlan(crop, effectivePlot, phenology.stageId, forecast),
    [crop, effectivePlot, phenology.stageId, forecast]
  );

  const savings = useMemo(
    () => computeResourceSavings(crop, effectivePlot, irrigation, nutrient),
    [crop, effectivePlot, irrigation, nutrient]
  );

  const yieldReport = useMemo(
    () => computeYieldGap(crop, effectivePlot, irrigation.waterAdequacyPct, health.nutrientScore, health.heatScore, topRisk?.riskScore ?? 15),
    [crop, effectivePlot, irrigation.waterAdequacyPct, health.nutrientScore, health.heatScore, topRisk]
  );

  const economics = useMemo(
    () => computeFarmEconomics(crop, effectivePlot, yieldReport),
    [crop, effectivePlot, yieldReport]
  );

  const alertCount = diseaseRisks.filter(r => r.riskLevel === 'High' || r.riskLevel === 'Alert').length;
  const sources = livePayload?.sources ?? DEFAULT_SOURCES;
  const fertilizerRates = livePayload?.fertilizerRates ?? [];

  const handleUpdatePlot = (updated: FarmPlot) => {
    setPlots(prev => prev.map(p => (p.id === updated.id ? updated : p)));
  };

  const handleAddPlot = (newPlot: FarmPlot) => {
    setPlots(prev => [...prev, newPlot]);
    setActivePlotId(newPlot.id);
    showToast(tr(language, 'toast.plotSaved', { name: newPlot.name }));
  };

  const handleLogIrrigation = () => {
    setIsIrrigating(true);
    setTimeout(() => {
      handleUpdatePlot({
        ...activePlot,
        waterSupplyFactor: 1.0,
        irrigationsLogged: activePlot.irrigationsLogged + 1,
        waterLoggedAt: new Date().toISOString(),
        observations: activePlot.observations.filter(o => o !== 'cracked-soil' && o !== 'curled-tips'),
      });
      setIsIrrigating(false);
      showToast(tr(language, 'toast.irrigationLogged', { mins: irrigation.pumpRuntimeMinutes, name: activePlot.name }));
    }, 1150);
  };

  const handleSubmitOutbreak = async (data: Omit<OutbreakReport, 'id' | 'reportedAt' | 'status'>) => {
    try {
      const saved = await postOutbreakReport(data);
      setOutbreaks(prev => [saved, ...prev.filter(x => x.id !== saved.id)]);
    } catch {
      const entry: OutbreakReport = {
        ...data,
        id: `rep-${Date.now()}`,
        reportedAt: tr(language, 'common.justNow'),
        status: 'New',
      };
      setOutbreaks(prev => [entry, ...prev]);
    }
    showToast(tr(language, 'toast.outbreakSent', { threat: data.threatName }));
  };

  const handleUpdateReportStatus = async (id: string, status: OutbreakReport['status']) => {
    setOutbreaks(prev => prev.map(r => (r.id === id ? { ...r, status } : r)));
    try {
      await patchOutbreakReport(id, status);
    } catch {
      // remain updated locally offline
    }
    showToast(tr(language, 'toast.reportUpdated', { status: tr(language, `reportStatus.${status}` as TranslationKey) }));
  };

  const handleAddInsuranceLog = (log: Omit<InsuranceEventLog, 'id'>) => {
    setInsuranceLogs(prev => [{ ...log, id: `ev-${Date.now()}` }, ...prev]);
    showToast(tr(language, 'toast.insuranceSaved'));
  };

  return (
    <div className="relative min-h-screen">
      <SeasonalBackdrop atmosphere={season.atmosphere} />

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 bg-loam-900 text-parchment-50 text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl border border-loam-700 animate-fade-in">
          {toast}
        </div>
      )}

      <AppShell
        language={language}
        onToggleLanguage={() => setLanguage(prev => (prev === 'en' ? 'ta' : 'en'))}
        role={role}
        onRoleChange={setRole}
        screen={screen}
        onScreenChange={setScreen}
        lastSavedLabel={lastSavedLabel}
        alertCount={alertCount}
        topBar={
          <LiveDataStatusBar
            language={language}
            sseConnected={sseConnected}
            serverReachable={serverReachable}
            sources={sources}
            isSyncing={isSyncing}
            onRefreshAll={handleRefreshAll}
          />
        }
      >
        {screen === 'home' && (
          <TodayHomeView
            language={language}
            plots={plots}
            activePlot={activePlot}
            onSelectPlot={setActivePlotId}
            onUpdatePlot={handleUpdatePlot}
            onAddPlot={handleAddPlot}
            onNavigate={setScreen}
            phenology={phenology}
            health={health}
            irrigation={irrigation}
            nutrient={nutrient}
            topRisk={topRisk}
            sprayWindow={sprayWindow}
            todayWeather={forecast[0]}
            neighborAlerts={outbreaks}
            isIrrigating={isIrrigating}
            onLogIrrigation={handleLogIrrigation}
            liveWaterTableMbgl={district.waterTableMbgl}
            liveCgwbCategory={district.cgwbCategory}
          />
        )}

        {screen === 'disease' && (
          <DiseaseShieldView
            language={language}
            activePlot={activePlot}
            risks={diseaseRisks}
            sprayWindow={sprayWindow}
            outbreakReports={outbreaks}
            onSubmitOutbreak={handleSubmitOutbreak}
          />
        )}

        {screen === 'resources' && (
          <ResourcesScheduleView
            language={language}
            activePlot={activePlot}
            onUpdatePlot={handleUpdatePlot}
            irrigation={irrigation}
            nutrient={nutrient}
            savings={savings}
            fertilizerRates={fertilizerRates}
          />
        )}

        {screen === 'economics' && (
          <YieldEconomicsView
            language={language}
            activePlot={effectivePlot}
            onUpdatePlot={handleUpdatePlot}
            yieldReport={yieldReport}
            economics={economics}
            insuranceLogs={insuranceLogs}
            onAddInsuranceLog={handleAddInsuranceLog}
            liveMandiRow={liveMandiRow}
          />
        )}

        {screen === 'officer' && (
          <ExtensionOfficerView
            language={language}
            outbreakReports={outbreaks}
            groundwaterByDistrict={groundwaterByDistrict}
            onUpdateReportStatus={handleUpdateReportStatus}
            onCsvUploaded={loadFromServer}
          />
        )}
      </AppShell>
    </div>
  );
};

export default App;
