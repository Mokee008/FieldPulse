import React, { useState } from 'react';
import {
  Droplets,
  Leaf,
  Plus,
  ShieldAlert,
  Volume2,
  VolumeX,
  Wind,
  CloudRain,
  Thermometer,
  CheckCircle2,
  AlertTriangle,
  Camera,
  Megaphone,
  X,
} from 'lucide-react';
import {
  CROP_PROFILES,
  DISTRICT_PROFILES,
  FIELD_OBSERVATION_TILES,
  POWER_WINDOWS,
  SEASON_PROFILES,
  SOIL_PROFILES,
  getCrop,
  getDistrict,
  getSoil,
} from '../../data/agronomyData.ts';
import { NPK_STAGE_TA } from '../../data/entityTamil.ts';
import { tr, pick, type TranslationKey } from '../../i18n/index.ts';
import type { CropHealthReport, PhenologyStatus } from '../../engine/cropHealth.ts';
import type { DiseaseRiskForecast, SprayWindowReport } from '../../engine/diseaseRisk.ts';
import type { IrrigationPlanResult, NutrientPlanResult } from '../../engine/resources.ts';
import type {
  AppScreen,
  CGWBCategory,
  CropId,
  FarmPlot,
  FieldObservationId,
  IrrigationSource,
  Language,
  OutbreakReport,
  WeatherDay,
} from '../../types/fieldpulse.ts';
import { LivingCropWidget } from '../visuals/LivingCropWidget.tsx';
import { WavyWaterVessel } from '../visuals/WavyWaterVessel.tsx';

interface TodayHomeViewProps {
  language: Language;
  plots: FarmPlot[];
  activePlot: FarmPlot;
  onSelectPlot: (id: string) => void;
  onUpdatePlot: (updated: FarmPlot) => void;
  onAddPlot: (newPlot: FarmPlot) => void;
  onNavigate: (screen: AppScreen) => void;
  phenology: PhenologyStatus;
  health: CropHealthReport;
  irrigation: IrrigationPlanResult;
  nutrient: NutrientPlanResult;
  topRisk: DiseaseRiskForecast | undefined;
  sprayWindow: SprayWindowReport;
  todayWeather: WeatherDay;
  neighborAlerts: OutbreakReport[];
  isIrrigating: boolean;
  onLogIrrigation: () => void;
  liveWaterTableMbgl: number;
  liveCgwbCategory: CGWBCategory;
}

export const TodayHomeView: React.FC<TodayHomeViewProps> = ({
  language,
  plots,
  activePlot,
  onSelectPlot,
  onUpdatePlot,
  onAddPlot,
  onNavigate,
  phenology,
  health,
  irrigation,
  nutrient,
  topRisk,
  sprayWindow,
  todayWeather,
  neighborAlerts,
  isIrrigating,
  onLogIrrigation,
  liveWaterTableMbgl,
  liveCgwbCategory,
}) => {
  const [showAddPlot, setShowAddPlot] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftDistrict, setDraftDistrict] = useState(activePlot.districtId);
  const [draftCrop, setDraftCrop] = useState<CropId>('groundnut');
  const [draftAcres, setDraftAcres] = useState(2);
  const [draftSource, setDraftSource] = useState<IrrigationSource>('borewell');

  const isTa = language === 'ta';
  const crop = getCrop(activePlot.cropId);
  const district = getDistrict(activePlot.districtId);
  const soil = getSoil(activePlot.soilId);

  const cropName = pick(language, crop.name, crop.tamilName);
  const districtName = pick(language, district.name, district.tamilName);
  const soilName = pick(language, soil.name, soil.tamilName);
  const methodName = tr(language, `method.${activePlot.irrigationMethod}` as TranslationKey);
  const powerSlotText = isTa
    ? POWER_WINDOWS[activePlot.powerWindow].tamil
    : POWER_WINDOWS[activePlot.powerWindow].hoursText;

  const toggleObservation = (id: FieldObservationId) => {
    const exists = activePlot.observations.includes(id);
    const next = exists
      ? activePlot.observations.filter(x => x !== id)
      : [...activePlot.observations, id];
    onUpdatePlot({ ...activePlot, observations: next });
  };

  const mainActionSentence = (() => {
    if (topRisk && topRisk.riskScore >= 72) {
      return tr(language, 'home.actionHighRisk', {
        threat: pick(language, topRisk.disease.name, topRisk.disease.tamilName),
        level: tr(language, `risk.${topRisk.riskLevel}` as TranslationKey),
      });
    }
    if (irrigation.pumpRuntimeMinutes > 0 && irrigation.waterAdequacyPct < 92) {
      return tr(language, 'home.actionIrrigate', {
        hp: activePlot.pumpSizeHp,
        mins: irrigation.pumpRuntimeMinutes,
        crop: cropName,
      });
    }
    if (irrigation.waterAdequacyPct > 112 || activePlot.observations.includes('standing-water')) {
      return tr(language, 'home.actionWaterlogged');
    }
    return tr(language, 'home.actionHealthy', { crop: cropName });
  })();

  const handleVoiceReadout = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const text = tr(language, 'home.voiceSummary', {
      plot: activePlot.name,
      crop: cropName,
      state: tr(language, `health.${health.state}` as TranslationKey),
      score: health.overallScore,
      action: mainActionSentence,
      temp: todayWeather.tempMaxC,
      rh: todayWeather.humidityPct,
      spray: sprayWindow.canSprayToday ? tr(language, 'disease.safeToSpray') : tr(language, 'disease.doNotSpray'),
    });
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = isTa ? 'ta-IN' : 'en-IN';
    utter.rate = 0.94;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleCreatePlot = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenDist = getDistrict(draftDistrict);
    const chosenCrop = getCrop(draftCrop);
    const sowDate = new Date();
    sowDate.setDate(sowDate.getDate() - 28);
    const newPlot: FarmPlot = {
      id: `plot-${Date.now()}`,
      name: draftName.trim() || `${pick(language, chosenDist.name, chosenDist.tamilName)} ${pick(language, chosenCrop.name, chosenCrop.tamilName)}`,
      districtId: chosenDist.id,
      cropId: chosenCrop.id,
      variety: chosenCrop.varietyExample.split('/')[0].trim(),
      seasonId: chosenCrop.defaultSeasonId,
      soilId: chosenDist.dominantSoilId,
      sowingDate: sowDate.toISOString().split('T')[0],
      acreage: Math.max(0.5, draftAcres),
      irrigationSource: draftSource,
      irrigationMethod: draftSource === 'drip' ? 'drip' : 'furrow',
      pumpSizeHp: 5,
      powerWindow: 'morning',
      observations: [],
      irrigationsLogged: 0,
      waterSupplyFactor: 0.96,
    };
    onAddPlot(newPlot);
    setShowAddPlot(false);
    setDraftName('');
  };

  const sameCropNeighborAlerts = neighborAlerts.filter(r => r.cropId === activePlot.cropId);
  const npkTa = NPK_STAGE_TA[`${crop.id}:${nutrient.activeSplit.stageId}`];
  const draftDistObj = getDistrict(draftDistrict);
  const draftSoilObj = getSoil(draftDistObj.dominantSoilId);
  const draftSeasonObj = SEASON_PROFILES.find(s => s.id === getCrop(draftCrop).defaultSeasonId) ?? SEASON_PROFILES[0];
  const nextSafeLocalized = `${tr(language, `day.${sprayWindow.nextSafeDayName}` as TranslationKey)} (${sprayWindow.nextSafeDateLabel})`;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Plot Switcher Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {plots.map(p => {
          const active = p.id === activePlot.id;
          const pCrop = getCrop(p.cropId);
          return (
            <button
              key={p.id}
              onClick={() => onSelectPlot(p.id)}
              className={`tap-spring touch-target px-3.5 py-2 rounded-2xl border text-left transition-all ${
                active
                  ? 'bg-loam-800 text-parchment-50 border-loam-900 shadow-sm'
                  : 'bg-parchment-50/90 text-loam-800 border-parchment-300 hover:bg-white'
              }`}
            >
              <div className="text-xs font-bold leading-tight">{p.name}</div>
              <div className={`text-[10px] ${active ? 'text-harvest-300' : 'text-loam-500'}`}>
                {pick(language, pCrop.name, pCrop.tamilName)} • {p.acreage} {tr(language, 'common.acres')}
              </div>
            </button>
          );
        })}

        <button
          onClick={() => setShowAddPlot(true)}
          className="tap-spring touch-target px-3.5 py-2 rounded-2xl border border-dashed border-loam-400 text-loam-700 hover:bg-parchment-200/60 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{tr(language, 'home.addPlot')}</span>
        </button>

        <div className="ml-auto hidden lg:flex items-center gap-2 text-xs font-medium text-loam-700 bg-parchment-50/85 border border-parchment-300 rounded-2xl px-3 py-2">
          <span className="inline-flex items-center gap-1"><Thermometer className="w-3.5 h-3.5 text-terra-500" />{todayWeather.tempMaxC}°C</span>
          <span className="text-parchment-400">|</span>
          <span className="inline-flex items-center gap-1"><CloudRain className="w-3.5 h-3.5 text-water-500" />{todayWeather.rainMm} {isTa ? 'மி.மீ' : 'mm'}</span>
          <span className="text-parchment-400">|</span>
          <span className="inline-flex items-center gap-1"><Wind className="w-3.5 h-3.5 text-loam-500" />{todayWeather.windKmh} {isTa ? 'கி.மீ/மணி' : 'km/h'}</span>
          <span className="text-parchment-400">|</span>
          <span className="font-mono text-[11px]">{todayWeather.humidityPct}% RH</span>
        </div>
      </div>

      {/* Neighbor Outbreak Radar Banner */}
      {sameCropNeighborAlerts.length > 0 && (
        <div className="rounded-2xl bg-terra-50 border border-terra-300 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5 text-terra-700">
            <Megaphone className="w-5 h-5 shrink-0 mt-0.5 text-terra-600" />
            <div className="text-xs sm:text-sm">
              <strong>{tr(language, 'home.neighborWatch')}</strong>{' '}
              {tr(language, 'home.neighborLine', {
                threat: sameCropNeighborAlerts[0].threatName,
                km: sameCropNeighborAlerts[0].distanceKm,
                note: sameCropNeighborAlerts[0].locationNote,
              })}
            </div>
          </div>
          <button
            onClick={() => onNavigate('disease')}
            className="tap-spring shrink-0 px-3 py-1.5 rounded-xl bg-terra-500 hover:bg-terra-600 text-white text-xs font-bold"
          >
            {tr(language, 'home.openDisease')}
          </button>
        </div>
      )}

      {/* Hero: Today's Main Action */}
      <section className="rounded-3xl bg-gradient-to-br from-leaf-700 via-leaf-800 to-loam-900 text-parchment-50 p-5 sm:p-6 shadow-md relative overflow-hidden">
        <div className="absolute -right-14 -bottom-14 w-56 h-56 rounded-full bg-harvest-400/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 font-mono uppercase tracking-wider">
                {tr(language, 'home.todaysAction')}
              </span>
              <span className="text-leaf-100">{districtName} • {soilName}</span>
              <span className="text-harvest-300 font-semibold">{activePlot.acreage} {tr(language, 'common.acresFull')}</span>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-[26px] font-serif font-semibold leading-snug text-white">
              {mainActionSentence}
            </h1>

            <div className="grid grid-cols-3 gap-2.5 pt-1 max-w-lg">
              <div className="bg-white/10 border border-white/15 rounded-2xl px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-leaf-100">{tr(language, 'home.pumpTime')}</div>
                <div className="text-lg font-bold font-mono text-white">{irrigation.pumpRuntimeMinutes} {tr(language, 'common.min')}</div>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-2xl px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-leaf-100">{tr(language, 'home.plotWater')}</div>
                <div className="text-lg font-bold font-mono text-white">
                  {(irrigation.totalPlotLitersDay / 1000).toFixed(1)} kL
                </div>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-2xl px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-leaf-100">{tr(language, 'home.topRisk')}</div>
                <div className={`text-lg font-bold font-mono ${topRisk && topRisk.riskScore >= 56 ? 'text-harvest-300' : 'text-leaf-200'}`}>
                  {topRisk ? tr(language, `risk.${topRisk.riskLevel}` as TranslationKey) : tr(language, 'risk.Low')}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap lg:flex-col gap-2.5 lg:min-w-[225px]">
            <button
              onClick={onLogIrrigation}
              className="tap-spring touch-target flex-1 lg:flex-none px-4 py-3 rounded-2xl bg-harvest-300 hover:bg-harvest-400 text-loam-900 font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <Droplets className="w-4 h-4" />
              <span>{tr(language, 'home.logIrrigation')}</span>
            </button>

            <button
              onClick={handleVoiceReadout}
              className="tap-spring touch-target flex-1 lg:flex-none px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold text-xs inline-flex items-center justify-center gap-2"
            >
              {isSpeaking ? <VolumeX className="w-4 h-4 text-harvest-300" /> : <Volume2 className="w-4 h-4 text-harvest-300" />}
              <span>{isSpeaking ? tr(language, 'home.stopAudio') : tr(language, 'home.listenAdvice')}</span>
            </button>

            <button
              onClick={() => onNavigate('disease')}
              className="tap-spring touch-target flex-1 lg:flex-none px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-leaf-50 font-semibold text-xs inline-flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" />
              <span>{tr(language, 'home.checkLeaf')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Centerpiece Duo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <LivingCropWidget
            language={language}
            cropId={activePlot.cropId}
            cropName={cropName}
            phenology={phenology}
            healthState={health.state}
            overallScore={health.overallScore}
            visualFlags={health.visualFlags}
            isIrrigating={isIrrigating}
          />

          <div className="almanac-card rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: tr(language, 'home.waterScoreLabel'), val: health.waterScore, color: 'bg-water-500' },
              { label: tr(language, 'home.diseaseScoreLabel'), val: health.diseaseScore, color: 'bg-terra-500' },
              { label: tr(language, 'home.nutrientScoreLabel'), val: health.nutrientScore, color: 'bg-leaf-500' },
              { label: tr(language, 'home.heatScoreLabel'), val: health.heatScore, color: 'bg-harvest-400' },
            ].map(f => (
              <div key={f.label}>
                <div className="flex justify-between text-xs font-semibold text-loam-700 mb-1">
                  <span>{f.label}</span>
                  <span className="font-mono">{f.val}</span>
                </div>
                <div className="h-2 rounded-full bg-parchment-300 overflow-hidden">
                  <div className={`h-full rounded-full ${f.color} transition-all duration-500`} style={{ width: `${f.val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <WavyWaterVessel
            language={language}
            adequacyPct={irrigation.waterAdequacyPct}
            waterTableMbgl={liveWaterTableMbgl}
            cgwbCategory={liveCgwbCategory}
            sustainableCapMm={irrigation.sustainableCapMmDay}
            isWaterCapped={irrigation.isWaterCapped}
            onIrrigateClick={onLogIrrigation}
            isIrrigating={isIrrigating}
          />

          <div className="almanac-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-loam-800 mb-2">
              <span>{tr(language, 'home.testWaterSupply')}</span>
              <span className="font-mono text-water-700">{Math.round(activePlot.waterSupplyFactor * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.45"
              max="1.35"
              step="0.05"
              value={activePlot.waterSupplyFactor}
              onChange={e => onUpdatePlot({ ...activePlot, waterSupplyFactor: parseFloat(e.target.value) })}
              className="field-slider water w-full"
            />
            <div className="flex justify-between text-[10px] text-loam-500 mt-1.5">
              <span>{tr(language, 'home.drySpell')}</span>
              <span>{tr(language, 'home.balanced')}</span>
              <span>{tr(language, 'home.waterlogged')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top 3 Priorities */}
      <section className="almanac-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-serif font-bold text-loam-900">{tr(language, 'home.topThree')}</h2>
          <span className="text-xs text-loam-500 font-medium">
            {isTa ? phenology.tamilCriticalWindowNote.split(':')[0] : phenology.criticalWindowNote.split(':')[0]}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            onClick={() => onNavigate('resources')}
            className="tap-spring text-left rounded-2xl p-4 bg-water-50/80 border border-water-200 hover:border-water-400 transition"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-water-800">
                <Droplets className="w-4 h-4 text-water-600" /> {tr(language, 'home.p1Title')}
              </span>
              <span className="text-[11px] font-mono font-bold text-water-700">{irrigation.pumpRuntimeMinutes} {tr(language, 'common.min')}</span>
            </div>
            <p className="text-xs text-loam-700 leading-relaxed">
              {tr(language, 'home.p1Body', {
                mm: irrigation.recommendedNetMmDay,
                liters: irrigation.litersPerAcreDay.toLocaleString(isTa ? 'ta-IN' : 'en-IN'),
                method: methodName,
                slot: powerSlotText,
              })}
            </p>
          </button>

          <button
            onClick={() => onNavigate('disease')}
            className={`tap-spring text-left rounded-2xl p-4 border transition ${
              sprayWindow.canSprayToday
                ? 'bg-leaf-50/80 border-leaf-200 hover:border-leaf-400'
                : 'bg-terra-50/80 border-terra-200 hover:border-terra-400'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${sprayWindow.canSprayToday ? 'text-leaf-800' : 'text-terra-700'}`}>
                <ShieldAlert className="w-4 h-4" /> {tr(language, 'home.p2Title')}
              </span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/80">
                {sprayWindow.canSprayToday ? tr(language, 'home.p2Safe') : tr(language, 'home.p2Hold')}
              </span>
            </div>
            <p className="text-xs text-loam-700 leading-relaxed">
              {sprayWindow.canSprayToday
                ? tr(language, 'home.p2BodySafe', {
                    threat: topRisk ? pick(language, topRisk.disease.name, topRisk.disease.tamilName) : '',
                  })
                : tr(language, 'home.p2BodyHold', {
                    reason: isTa ? sprayWindow.tamilReasons[0] : sprayWindow.reasons[0],
                    next: nextSafeLocalized,
                  })}
            </p>
          </button>

          <button
            onClick={() => onNavigate('resources')}
            className="tap-spring text-left rounded-2xl p-4 bg-harvest-50/80 border border-harvest-200 hover:border-harvest-400 transition"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-harvest-600">
                <Leaf className="w-4 h-4 text-leaf-600" /> {tr(language, 'home.p3Title')}
              </span>
              <span className="text-[11px] font-mono font-bold text-loam-700">
                N{nutrient.adjustedN}·P{nutrient.adjustedP}·K{nutrient.adjustedK}
              </span>
            </div>
            <p className="text-xs text-loam-700 leading-relaxed">
              {nutrient.rainWashoffWarning
                ? isTa ? nutrient.tamilRainWashoffText : nutrient.rainWashoffText
                : `${isTa && npkTa ? npkTa.stage : nutrient.activeSplit.stageLabel}: ${isTa && npkTa ? npkTa.tip : nutrient.organicNudge}`}
            </p>
          </button>
        </div>
      </section>

      {/* Interactive Field Check Tiles — 100% localized titles AND hints! */}
      <section className="almanac-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-lg font-serif font-bold text-loam-900">{tr(language, 'home.fieldCheck')}</h2>
            <p className="text-xs text-loam-600">{tr(language, 'home.fieldCheckSub')}</p>
          </div>
          {activePlot.observations.length > 0 && (
            <button
              onClick={() => onUpdatePlot({ ...activePlot, observations: [] })}
              className="text-xs font-semibold text-terra-600 hover:underline"
            >
              {tr(language, 'home.clearChecked', { count: activePlot.observations.length })}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {FIELD_OBSERVATION_TILES.map(tile => {
            const selected = activePlot.observations.includes(tile.id);
            return (
              <button
                key={tile.id}
                onClick={() => toggleObservation(tile.id)}
                className={`tap-spring touch-target p-3 rounded-2xl border text-left transition ${
                  selected
                    ? tile.category === 'disease'
                      ? 'bg-terra-500 text-white border-terra-600 shadow-sm'
                      : tile.category === 'water'
                      ? 'bg-water-600 text-white border-water-700 shadow-sm'
                      : 'bg-harvest-500 text-white border-harvest-600 shadow-sm'
                    : 'bg-white border-parchment-300 text-loam-800 hover:bg-parchment-100'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="text-xs font-bold leading-snug">
                    {tr(language, `obs.${tile.id}.label` as TranslationKey)}
                  </span>
                  {selected && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                </div>
                <p className={`text-[10px] mt-1 leading-snug ${selected ? 'text-white/90' : 'text-loam-500'}`}>
                  {tr(language, `obs.${tile.id}.hint` as TranslationKey)}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-3 p-3 rounded-2xl bg-parchment-100 border border-parchment-300 flex items-start gap-2 text-xs text-loam-700">
          {health.state === 'Thriving' ? (
            <CheckCircle2 className="w-4 h-4 text-leaf-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-terra-600 shrink-0 mt-0.5" />
          )}
          <span>{isTa ? health.tamilSummary : health.plainSummary}</span>
        </div>
      </section>

      {/* Add Plot Modal */}
      {showAddPlot && (
        <div className="fixed inset-0 z-50 bg-loam-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreatePlot} className="bg-parchment-50 border border-parchment-300 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-loam-900">{tr(language, 'home.addPlotTitle')}</h3>
              <button
                type="button"
                onClick={() => setShowAddPlot(false)}
                aria-label={tr(language, 'common.close')}
                className="p-1.5 rounded-full hover:bg-parchment-200"
              >
                <X className="w-5 h-5 text-loam-600" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-loam-700 block mb-1">{tr(language, 'home.plotName')}</label>
              <input
                type="text"
                placeholder={tr(language, 'home.plotNamePlaceholder')}
                value={draftName}
                onChange={e => setDraftName(e.target.value)}
                className="w-full touch-target px-3.5 rounded-xl bg-white border border-parchment-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-loam-700 block mb-1">{tr(language, 'home.district')}</label>
                <select
                  value={draftDistrict}
                  onChange={e => setDraftDistrict(e.target.value)}
                  className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 text-sm"
                >
                  {DISTRICT_PROFILES.map(d => (
                    <option key={d.id} value={d.id}>{pick(language, d.name, d.tamilName)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-loam-700 block mb-1">{tr(language, 'home.crop')}</label>
                <select
                  value={draftCrop}
                  onChange={e => setDraftCrop(e.target.value as CropId)}
                  className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 text-sm"
                >
                  {CROP_PROFILES.map(c => (
                    <option key={c.id} value={c.id}>{pick(language, c.name, c.tamilName)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-loam-700 block mb-1">{tr(language, 'home.areaAcres')}</label>
                <input
                  type="number"
                  min="0.5"
                  max="50"
                  step="0.5"
                  value={draftAcres}
                  onChange={e => setDraftAcres(parseFloat(e.target.value) || 1)}
                  className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-loam-700 block mb-1">{tr(language, 'home.waterSource')}</label>
                <select
                  value={draftSource}
                  onChange={e => setDraftSource(e.target.value as IrrigationSource)}
                  className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 text-sm"
                >
                  <option value="borewell">{tr(language, 'home.sourceBorewell')}</option>
                  <option value="canal">{tr(language, 'home.sourceCanal')}</option>
                  <option value="drip">{tr(language, 'home.sourceDrip')}</option>
                  <option value="rainfed">{tr(language, 'home.sourceRainfed')}</option>
                </select>
              </div>
            </div>

            <p className="text-[11px] text-loam-500">
              {tr(language, 'home.autoFillNote', {
                soil: pick(language, draftSoilObj.name, draftSoilObj.tamilName),
                season: pick(language, draftSeasonObj.name, draftSeasonObj.tamilName),
              })}
            </p>

            <button
              type="submit"
              className="tap-spring touch-target w-full rounded-2xl bg-leaf-600 hover:bg-leaf-700 text-white font-bold text-sm"
            >
              {tr(language, 'home.savePlotOffline')}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
