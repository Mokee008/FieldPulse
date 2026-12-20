import React from 'react';
import {
  Droplets,
  Zap,
  Leaf,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  Clock,
  FlaskConical,
  IndianRupee,
} from 'lucide-react';
import {
  IRRIGATION_EFFICIENCY,
  POWER_WINDOWS,
  getCrop,
  getDistrict,
  getSoil,
} from '../../data/agronomyData.ts';
import { NPK_STAGE_TA, POWER_WINDOW_NOTE_TA } from '../../data/entityTamil.ts';
import { tr, pick, type TranslationKey } from '../../i18n/index.ts';
import type { LiveFertilizerRow } from '../../services/liveDataClient.ts';
import type {
  IrrigationPlanResult,
  NutrientPlanResult,
  ResourceSavingsSummary,
} from '../../engine/resources.ts';
import type {
  FarmPlot,
  IrrigationMethod,
  Language,
  PowerWindowId,
  PumpSizeHp,
  SoilHealthCard,
} from '../../types/fieldpulse.ts';

interface ResourcesScheduleViewProps {
  language: Language;
  activePlot: FarmPlot;
  onUpdatePlot: (updated: FarmPlot) => void;
  irrigation: IrrigationPlanResult;
  nutrient: NutrientPlanResult;
  savings: ResourceSavingsSummary;
  fertilizerRates: LiveFertilizerRow[];
}

export const ResourcesScheduleView: React.FC<ResourcesScheduleViewProps> = ({
  language,
  activePlot,
  onUpdatePlot,
  irrigation,
  nutrient,
  savings,
  fertilizerRates,
}) => {
  const isTa = language === 'ta';
  const crop = getCrop(activePlot.cropId);
  const district = getDistrict(activePlot.districtId);
  const soil = getSoil(activePlot.soilId);

  const shc: SoilHealthCard = activePlot.soilHealthCard ?? {
    ph: soil.defaultPh,
    nitrogen: 'Medium',
    phosphorus: 'Medium',
    potassium: 'Medium',
  };

  const updateShc = (patch: Partial<SoilHealthCard>) => {
    onUpdatePlot({ ...activePlot, soilHealthCard: { ...shc, ...patch } });
  };

  const waterLakhL = (savings.waterSavedLitersSeason / 100_000).toFixed(1);
  const npkTa = NPK_STAGE_TA[`${crop.id}:${nutrient.activeSplit.stageId}`];
  const methodLabel = (m: IrrigationMethod) => tr(language, `method.${m}` as TranslationKey);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header + Savings Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-water-700 via-water-800 to-loam-900 text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-water-200">
              {tr(language, 'res.badge')}
            </span>
            <h1 className="text-2xl font-serif font-bold mt-1">{tr(language, 'res.title')}</h1>
            <p className="text-xs text-water-100 mt-1">
              {tr(language, 'res.subtitle', {
                plot: activePlot.name,
                acres: activePlot.acreage,
                crop: pick(language, crop.name, crop.tamilName),
              })}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2.5">
              <div className="text-[10px] text-water-200 uppercase">{tr(language, 'res.waterSaved')}</div>
              <div className="text-lg font-bold font-mono">{waterLakhL} {tr(language, 'res.lakhL')}</div>
              <div className="text-[10px] text-water-200">{Math.round(savings.waterSavedLitersSeason / 1000).toLocaleString()} kL</div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2.5">
              <div className="text-[10px] text-water-200 uppercase">{tr(language, 'res.pumpEnergy')}</div>
              <div className="text-lg font-bold font-mono">{savings.powerSavedKwhSeason.toLocaleString()} kWh</div>
              <div className="text-[10px] text-water-200">{tr(language, 'res.fewerRunHrs')}</div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2.5">
              <div className="text-[10px] text-water-200 uppercase">{tr(language, 'res.ureaCut')}</div>
              <div className="text-lg font-bold font-mono">{savings.fertilizerSavedKgSeason} {isTa ? 'கி.கி' : 'kg'}</div>
              <div className="text-[10px] text-water-200">{tr(language, 'res.splitDosed')}</div>
            </div>
            <div className="bg-harvest-300/20 border border-harvest-300/40 rounded-2xl px-3.5 py-2.5">
              <div className="text-[10px] text-harvest-200 uppercase">{tr(language, 'res.moneySaved')}</div>
              <div className="text-lg font-bold font-mono text-harvest-200">₹{savings.moneySavedInrSeason.toLocaleString(isTa ? 'ta-IN' : 'en-IN')}</div>
              <div className="text-[10px] text-harvest-100">{tr(language, 'res.perSeason')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Hardware & Electricity Controls */}
      <section className="almanac-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-serif font-bold text-loam-900">{tr(language, 'res.hardwareTitle')}</h2>
          <span className="text-xs text-loam-500">{tr(language, 'res.hardwareSub')}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-loam-700 flex items-center gap-1.5 mb-2">
              <Zap className="w-3.5 h-3.5 text-harvest-500" /> {tr(language, 'res.pumpSize')}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {([3, 5, 7.5] as PumpSizeHp[]).map(hp => (
                <button
                  key={hp}
                  onClick={() => onUpdatePlot({ ...activePlot, pumpSizeHp: hp })}
                  className={`tap-spring touch-target rounded-xl border text-xs font-bold ${
                    activePlot.pumpSizeHp === hp ? 'bg-loam-800 text-white border-loam-900' : 'bg-white border-parchment-300 text-loam-700'
                  }`}
                >
                  {hp} HP
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-loam-700 flex items-center gap-1.5 mb-2">
              <Droplets className="w-3.5 h-3.5 text-water-600" /> {tr(language, 'res.irrigationMethod')}
            </label>
            <select
              value={activePlot.irrigationMethod}
              onChange={e => onUpdatePlot({ ...activePlot, irrigationMethod: e.target.value as IrrigationMethod })}
              className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 text-sm font-semibold"
            >
              {(Object.keys(IRRIGATION_EFFICIENCY) as IrrigationMethod[]).map(m => (
                <option key={m} value={m}>
                  {tr(language, 'res.effLabel', {
                    label: methodLabel(m),
                    pct: Math.round(IRRIGATION_EFFICIENCY[m].efficiency * 100),
                  })}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-loam-700 flex items-center gap-1.5 mb-2">
              <Clock className="w-3.5 h-3.5 text-leaf-700" /> {tr(language, 'res.powerWindow')}
            </label>
            <select
              value={activePlot.powerWindow}
              onChange={e => onUpdatePlot({ ...activePlot, powerWindow: e.target.value as PowerWindowId })}
              className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 text-sm font-semibold"
            >
              {(Object.keys(POWER_WINDOWS) as PowerWindowId[]).map(pw => (
                <option key={pw} value={pw}>
                  {tr(language, `power.${pw}` as TranslationKey)} ({isTa ? POWER_WINDOW_NOTE_TA[pw] : POWER_WINDOWS[pw].hoursText})
                </option>
              ))}
            </select>
          </div>
        </div>

        {activePlot.irrigationMethod !== 'drip' && irrigation.dripSavingsPctVsCurrent > 0 && (
          <div className="rounded-2xl bg-leaf-50 border border-leaf-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-leaf-900">
            <span className="inline-flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-leaf-700 shrink-0" />
              {tr(language, 'res.dripBanner', {
                method: methodLabel(activePlot.irrigationMethod),
                pct: irrigation.dripSavingsPctVsCurrent,
                liters: irrigation.dripLitersSavedPerDayAcre.toLocaleString(isTa ? 'ta-IN' : 'en-IN'),
              })}
            </span>
            <button
              onClick={() => onUpdatePlot({ ...activePlot, irrigationMethod: 'drip' })}
              className="tap-spring px-3 py-1.5 rounded-xl bg-leaf-600 hover:bg-leaf-700 text-white font-bold"
            >
              {tr(language, 'res.previewDrip')}
            </button>
          </div>
        )}
      </section>

      {/* 7-Day Power-Aware Irrigation Plan */}
      <section className="almanac-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-serif font-bold text-loam-900">{tr(language, 'res.planTitle')}</h2>
            <p className="text-xs text-loam-600">
              {tr(language, 'res.planSub', {
                eto: irrigation.etoMmDay,
                kc: irrigation.kcCurrent,
                etc: irrigation.etcMmDay,
                district: pick(language, district.name, district.tamilName),
                cap: irrigation.sustainableCapMmDay,
              })}
            </p>
          </div>
          {irrigation.isWaterCapped && (
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-terra-100 text-terra-700 border border-terra-300">
              {tr(language, 'res.aquiferCapActive')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
          {irrigation.weeklySchedule.map((day, idx) => {
            const active = day.irrigateNetMm > 0;
            return (
              <div
                key={idx}
                className={`rounded-2xl p-3 border flex flex-col justify-between ${
                  active ? 'bg-water-50/85 border-water-300' : 'bg-parchment-100/70 border-parchment-300 opacity-85'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-loam-900">
                      {tr(language, `day.${day.dayName}` as TranslationKey)}
                    </span>
                    {day.rainMm >= 3 && (
                      <span className="text-[10px] font-mono text-water-700 font-semibold">{day.rainMm}{isTa ? 'மி.மீ' : 'mm'}</span>
                    )}
                  </div>
                  <div className="text-[10px] text-loam-500 mb-2">{day.dateLabel}</div>

                  {active ? (
                    <>
                      <div className="text-xl font-bold font-mono text-water-800">{day.runtimeMinutes}{isTa ? 'நி' : 'm'}</div>
                      <div className="text-[11px] font-semibold text-loam-700">
                        {day.irrigateNetMm} {isTa ? 'மி.மீ' : 'mm'} • {(day.grossLitersPlot / 1000).toFixed(1)} kL
                      </div>
                    </>
                  ) : (
                    <div className="py-2 text-xs font-bold text-leaf-700 uppercase">{tr(language, 'res.pumpOff')}</div>
                  )}
                </div>

                <div className="mt-2.5 pt-2 border-t border-black/10 text-[10px] text-loam-600 leading-snug">
                  {isTa ? day.tamilActionNote : day.actionNote}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Tamil Nadu Fertilizer MRP Strip */}
      {fertilizerRates.length > 0 && (
        <section className="almanac-card rounded-3xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-serif font-bold text-loam-900">{tr(language, 'res.liveRatesTitle')}</h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-parchment-200 border border-parchment-300 text-loam-700">
              {fertilizerRates[0].source_status === 'LIVE'
                ? tr(language, 'data.live')
                : fertilizerRates[0].source_status === 'MANUAL'
                ? tr(language, 'data.manual')
                : tr(language, 'data.fallback')}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {fertilizerRates.map(f => (
              <div key={f.id} className="rounded-2xl bg-white border border-parchment-300 p-3">
                <div className="text-[11px] font-bold text-loam-900 leading-snug">
                  {pick(language, f.name_en, f.name_ta)}
                </div>
                <div className="font-mono text-base font-bold text-leaf-800 mt-1">
                  ₹{f.subsidized_price_inr}
                </div>
                <div className="text-[10px] text-loam-500">
                  {tr(language, 'res.perBag', { kg: f.bag_weight_kg })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Split-Dose Fertilizer & Soil Health Card */}
      <section className="almanac-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-serif font-bold text-loam-900 flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-leaf-700" />
              {tr(language, 'res.fertTitle')}
            </h2>
            <p className="text-xs text-loam-600">{tr(language, 'res.fertSub')}</p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-leaf-100 text-leaf-800 border border-leaf-300">
            <IndianRupee className="w-3.5 h-3.5" /> {tr(language, 'res.saveVsBlanket', { amt: nutrient.costSavedInrPerAcre })}
          </span>
        </div>

        <div className={`rounded-2xl p-3.5 border flex items-start gap-2.5 text-xs ${
          nutrient.rainWashoffWarning ? 'bg-terra-50 border-terra-300 text-terra-700' : 'bg-leaf-50 border-leaf-200 text-leaf-900'
        }`}>
          {nutrient.rainWashoffWarning ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-terra-600" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-leaf-600" />
          )}
          <span className="font-medium">{isTa ? nutrient.tamilRainWashoffText : nutrient.rainWashoffText}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 rounded-2xl p-4 bg-white border border-parchment-300 space-y-3">
            <div className="text-[11px] font-mono uppercase text-loam-500">{tr(language, 'res.currentStageRec')}</div>
            <div className="font-serif text-lg font-bold text-loam-900">
              {isTa && npkTa ? npkTa.stage : nutrient.activeSplit.stageLabel}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-leaf-50 border border-leaf-200 p-3 text-center">
                <div className="text-[10px] font-bold uppercase text-leaf-700">{tr(language, 'res.nitrogen')}</div>
                <div className="text-xl font-bold font-mono text-leaf-900">{nutrient.adjustedN} {isTa ? 'கி.கி' : 'kg'}</div>
                <div className="text-[10px] text-loam-500">{tr(language, 'res.bagUrea', { bags: nutrient.estimatedUreaBagsPerAcre })}</div>
              </div>
              <div className="rounded-xl bg-harvest-50 border border-harvest-200 p-3 text-center">
                <div className="text-[10px] font-bold uppercase text-harvest-600">{tr(language, 'res.phosphorus')}</div>
                <div className="text-xl font-bold font-mono text-loam-900">{nutrient.adjustedP} {isTa ? 'கி.கி' : 'kg'}</div>
                <div className="text-[10px] text-loam-500">{tr(language, 'common.perAcre')}</div>
              </div>
              <div className="rounded-xl bg-water-50 border border-water-200 p-3 text-center">
                <div className="text-[10px] font-bold uppercase text-water-700">{tr(language, 'res.potassium')}</div>
                <div className="text-xl font-bold font-mono text-water-900">{nutrient.adjustedK} {isTa ? 'கி.கி' : 'kg'}</div>
                <div className="text-[10px] text-loam-500">{tr(language, 'common.perAcre')}</div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-parchment-100 border border-parchment-300 text-xs text-loam-700 flex items-start gap-2">
              <Leaf className="w-4 h-4 text-leaf-700 shrink-0 mt-0.5" />
              <span><strong>{tr(language, 'res.organicBoost')}</strong> {isTa && npkTa ? npkTa.tip : nutrient.organicNudge}</span>
            </div>
          </div>

          <div className="lg:col-span-6 almanac-inset rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-loam-800">{tr(language, 'res.shcTitle')}</span>
              <span className="text-[11px] font-mono text-loam-600">pH {shc.ph.toFixed(1)}</span>
            </div>

            <div>
              <input
                type="range"
                min="4.8"
                max="9.0"
                step="0.1"
                value={shc.ph}
                onChange={e => updateShc({ ph: parseFloat(e.target.value) })}
                className="field-slider w-full"
              />
              <div className="flex justify-between text-[10px] text-loam-500 mt-1">
                <span>{tr(language, 'res.phAcidic')}</span>
                <span>{tr(language, 'res.phIdeal')}</span>
                <span>{tr(language, 'res.phAlkaline')}</span>
              </div>
            </div>

            {([
              ['nitrogen', 'res.nitrogen'],
              ['phosphorus', 'res.phosphorus'],
              ['potassium', 'res.potassium'],
            ] as const).map(([key, lblKey]) => (
              <div key={key} className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-loam-700">{tr(language, lblKey)}</span>
                <div className="grid grid-cols-3 gap-1.5 w-52">
                  {(['Low', 'Medium', 'High'] as const).map(lvl => (
                    <button
                      key={lvl}
                      onClick={() => updateShc({ [key]: lvl })}
                      className={`py-1.5 rounded-lg border font-semibold ${
                        shc[key] === lvl ? 'bg-loam-800 text-white border-loam-900' : 'bg-white border-parchment-300 text-loam-700'
                      }`}
                    >
                      {tr(language, `res.rating${lvl}` as TranslationKey)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
