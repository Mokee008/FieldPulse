import React, { useState } from 'react';
import {
  IndianRupee,
  TrendingUp,
  Scale,
  Store,
  FileText,
  Plus,
  Sprout,
  AlertTriangle,
} from 'lucide-react';
import { CROP_PROFILES, getCrop, getDistrict } from '../../data/agronomyData.ts';
import { tr, pick, type TranslationKey } from '../../i18n/index.ts';
import type { LiveMandiRow } from '../../services/liveDataClient.ts';
import {
  compareCropSuitability,
  evaluateMarketTiming,
  type EconomicsReport,
  type YieldGapReport,
} from '../../engine/economics.ts';
import type {
  FarmPlot,
  InsuranceEventLog,
  Language,
  WaterBudget,
} from '../../types/fieldpulse.ts';

interface YieldEconomicsViewProps {
  language: Language;
  activePlot: FarmPlot;
  onUpdatePlot: (updated: FarmPlot) => void;
  yieldReport: YieldGapReport;
  economics: EconomicsReport;
  insuranceLogs: InsuranceEventLog[];
  onAddInsuranceLog: (log: Omit<InsuranceEventLog, 'id'>) => void;
  liveMandiRow?: LiveMandiRow;
}

export const YieldEconomicsView: React.FC<YieldEconomicsViewProps> = ({
  language,
  activePlot,
  onUpdatePlot,
  yieldReport,
  economics,
  insuranceLogs,
  onAddInsuranceLog,
  liveMandiRow,
}) => {
  const isTa = language === 'ta';
  const crop = getCrop(activePlot.cropId);
  const district = getDistrict(activePlot.districtId);

  const [waterBudget, setWaterBudget] = useState<WaterBudget>(
    district.cgwbCategory === 'Over-Exploited' ? 'tight' : district.cgwbCategory === 'Safe' ? 'abundant' : 'moderate'
  );
  const [evType, setEvType] = useState<InsuranceEventLog['type']>('Extreme Rain');
  const [evSummary, setEvSummary] = useState('');

  const suitability = compareCropSuitability(CROP_PROFILES, district, waterBudget).slice(0, 5);
  const market = evaluateMarketTiming(crop, yieldReport.totalPlotForecastTonnes, economics.marketPricePerTonne);

  const updateCost = (key: keyof typeof crop.costsPerAcre, value: number) => {
    onUpdatePlot({
      ...activePlot,
      expensesOverride: { ...(activePlot.expensesOverride ?? {}), [key]: Math.max(0, value) },
    });
  };

  const handleLogEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evSummary.trim()) return;
    onAddInsuranceLog({
      plotId: activePlot.id,
      date: new Date().toISOString().split('T')[0],
      type: evType,
      summary: evSummary.trim(),
      severity: 'Moderate',
    });
    setEvSummary('');
  };

  const prices = market.trend.map(t => t.pricePerTonne);
  const minP = Math.min(...prices) * 0.96;
  const maxP = Math.max(...prices) * 1.03;
  const pts = market.trend
    .map((p, i) => {
      const x = 30 + (i / (market.trend.length - 1)) * 280;
      const y = 92 - ((p.pricePerTonne - minP) / (maxP - minP || 1)) * 68;
      return `${x},${y}`;
    })
    .join(' ');

  const weekLabel = (w: string) => {
    if (w.includes('Harvest')) return tr(language, 'week.Now');
    return tr(language, `week.${w}` as TranslationKey);
  };

  const pctPot = (v: number) => `${Math.max(0, Math.min(100, (v / yieldReport.potentialTonnesPerAcre) * 100))}%`;
  const plotLogs = insuranceLogs.filter(l => l.plotId === activePlot.id);
  const fmt = (n: number) => Math.round(n).toLocaleString(isTa ? 'ta-IN' : 'en-IN');

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Yield Gap Explainer */}
      <section className="almanac-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-harvest-600 font-semibold">
              {tr(language, 'econ.badge')}
            </span>
            <h1 className="text-2xl font-serif font-bold text-loam-900 mt-0.5">
              {tr(language, 'econ.title', {
                forecast: yieldReport.forecastTonnesPerAcre,
                total: yieldReport.totalPlotForecastTonnes,
              })}
            </h1>
            <p className="text-xs text-loam-600 mt-1">
              {isTa ? yieldReport.tamilSummaryLine : yieldReport.summaryLine}
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase text-loam-500 font-bold">{tr(language, 'econ.fullPotential')}</div>
            <div className="font-serif text-2xl font-bold text-leaf-700">
              {yieldReport.potentialTonnesPerAcre} {isTa ? 'டன்/ஏ' : 't/ac'}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-7 rounded-2xl overflow-hidden flex bg-parchment-200 border border-parchment-300">
            <div
              className="bg-leaf-600 h-full flex items-center justify-center text-[11px] font-bold text-white transition-all"
              style={{ width: pctPot(yieldReport.forecastTonnesPerAcre) }}
            >
              {yieldReport.forecastTonnesPerAcre} {isTa ? 'டன்' : 't'}
            </div>
            {yieldReport.lostWaterTonnesPerAcre > 0 && (
              <div className="bg-water-500 h-full transition-all" style={{ width: pctPot(yieldReport.lostWaterTonnesPerAcre) }} />
            )}
            {yieldReport.lostNutrientHeatTonnesPerAcre > 0 && (
              <div className="bg-harvest-400 h-full transition-all" style={{ width: pctPot(yieldReport.lostNutrientHeatTonnesPerAcre) }} />
            )}
            {yieldReport.atRiskDiseaseTonnesPerAcre > 0 && (
              <div className="bg-terra-500 h-full transition-all" style={{ width: pctPot(yieldReport.atRiskDiseaseTonnesPerAcre) }} />
            )}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-loam-700">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-leaf-600" />{tr(language, 'econ.legendProtected', { val: yieldReport.forecastTonnesPerAcre })}</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-water-500" />{tr(language, 'econ.legendWater', { val: yieldReport.lostWaterTonnesPerAcre })}</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-harvest-400" />{tr(language, 'econ.legendSoilHeat', { val: yieldReport.lostNutrientHeatTonnesPerAcre })}</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-terra-500" />{tr(language, 'econ.legendDisease', { val: yieldReport.atRiskDiseaseTonnesPerAcre })}</span>
          </div>
        </div>
      </section>

      {/* Editable Profit/Loss & Break-Even */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 almanac-card rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-leaf-700" />
              <h2 className="text-lg font-serif font-bold text-loam-900">{tr(language, 'econ.ledgerTitle')}</h2>
            </div>
            {liveMandiRow && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-parchment-200 border border-parchment-300 text-loam-700">
                {liveMandiRow.source_status === 'LIVE'
                  ? tr(language, 'data.live')
                  : liveMandiRow.source_status === 'MANUAL'
                  ? tr(language, 'data.manual')
                  : tr(language, 'data.fallback')}
              </span>
            )}
          </div>

          {liveMandiRow && (
            <div className="text-[11px] text-water-800 bg-water-50 border border-water-200 rounded-xl px-3 py-2 font-medium">
              {tr(language, 'econ.mandiLiveHint', {
                price: fmt(liveMandiRow.modal_price_qtl * 10),
                market: liveMandiRow.market_name,
              })}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-bold text-loam-700 block mb-1">{tr(language, 'econ.acres')}</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={activePlot.acreage}
                onChange={e => onUpdatePlot({ ...activePlot, acreage: Math.max(0.5, parseFloat(e.target.value) || 0.5) })}
                className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 font-mono"
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className="font-bold text-loam-700 block mb-1">{tr(language, 'econ.mandiPriceLabel')}</label>
              <input
                type="number"
                step="500"
                value={economics.marketPricePerTonne}
                onChange={e => onUpdatePlot({ ...activePlot, marketPriceOverride: Math.max(500, parseInt(e.target.value) || 0) })}
                className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 font-mono"
              />
            </div>

            {(['seeds', 'fertilizer', 'protection', 'labor', 'irrigation', 'transport'] as const).map(k => (
              <div key={k}>
                <label className="font-semibold text-loam-600 block mb-1">{tr(language, `econ.cost.${k}` as TranslationKey)}</label>
                <input
                  type="number"
                  step="100"
                  value={activePlot.expensesOverride?.[k] ?? crop.costsPerAcre[k]}
                  onChange={e => updateCost(k, parseInt(e.target.value) || 0)}
                  className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 font-mono"
                />
              </div>
            ))}
          </div>
        </div>

        <div className={`lg:col-span-5 rounded-3xl p-5 border flex flex-col justify-between space-y-4 ${
          economics.isProfitable ? 'bg-leaf-50/90 border-leaf-300' : 'bg-rose-50/90 border-rose-300'
        }`}>
          <div>
            <span className="text-[11px] font-mono uppercase font-bold text-loam-600">
              {economics.isProfitable ? tr(language, 'econ.netProfitTitle') : tr(language, 'econ.netLossTitle')}
            </span>
            <div className={`font-serif text-4xl font-bold mt-1 ${economics.isProfitable ? 'text-leaf-800' : 'text-rose-800'}`}>
              ₹{fmt(Math.abs(economics.netProfitInr))}
            </div>
            <p className="text-xs text-loam-700 mt-1">
              {tr(language, 'econ.perAcreRoi', { perAcre: fmt(economics.profitPerAcreInr), roi: economics.roiPct })}
            </p>
          </div>

          <div className="rounded-2xl bg-white/85 border border-black/10 p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-loam-600">{tr(language, 'econ.grossRevenue')}</span>
              <span className="font-mono font-bold text-loam-900">₹{fmt(economics.grossRevenueInr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-loam-600">{tr(language, 'econ.totalCosts')}</span>
              <span className="font-mono font-bold text-terra-700">− ₹{fmt(economics.costs.total)}</span>
            </div>
            <div className="pt-2 border-t border-parchment-300 flex justify-between items-center">
              <span className="font-bold text-loam-900 inline-flex items-center gap-1">
                <Scale className="w-3.5 h-3.5 text-harvest-600" /> {tr(language, 'econ.breakEven')}
              </span>
              <span className="font-mono font-bold text-loam-900">
                ₹{fmt(economics.breakEvenPricePerQuintal)} {tr(language, 'common.perQuintal')}
              </span>
            </div>
            <p className="text-[10px] text-loam-500">
              {tr(language, 'econ.breakEvenHint', { price: fmt(economics.breakEvenPricePerTonne) })}
            </p>
          </div>
        </div>
      </section>

      {/* Crop Suitability Comparator */}
      <section className="almanac-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-serif font-bold text-loam-900 flex items-center gap-2">
              <Sprout className="w-5 h-5 text-leaf-700" />
              {tr(language, 'econ.suitabilityTitle', { district: pick(language, district.name, district.tamilName) })}
            </h2>
            <p className="text-xs text-loam-600">{tr(language, 'econ.suitabilitySub')}</p>
          </div>
          <div className="flex items-center gap-1 bg-parchment-200 p-1 rounded-xl border border-parchment-300">
            {(['tight', 'moderate', 'abundant'] as WaterBudget[]).map(wb => (
              <button
                key={wb}
                onClick={() => setWaterBudget(wb)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  waterBudget === wb ? 'bg-loam-800 text-white' : 'text-loam-700 hover:bg-white/60'
                }`}
              >
                {tr(language, `econ.water.${wb}` as TranslationKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {suitability.map(row => (
            <div key={row.crop.id} className="rounded-2xl p-3.5 bg-white border border-parchment-300 flex flex-col justify-between gap-2">
              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    row.fitBadge === 'Best Match'
                      ? 'bg-leaf-100 text-leaf-800'
                      : row.fitBadge === 'Good Option'
                      ? 'bg-harvest-100 text-harvest-600'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {tr(language, `econ.fit.${row.fitBadge}` as TranslationKey)}
                  </span>
                  <span className="font-mono text-xs font-bold text-loam-700">{row.fitScore}</span>
                </div>
                <div className="font-serif font-bold text-base text-loam-900">
                  {pick(language, row.crop.name, row.crop.tamilName)}
                </div>
                <div className="text-[11px] text-loam-500">
                  {tr(language, 'econ.cropMeta', {
                    days: row.crop.durationDays,
                    need: tr(language, `econ.waterClass.${row.crop.waterNeedClass}` as TranslationKey),
                  })}
                </div>
                <p className="text-[11px] text-loam-700 mt-1.5 leading-snug">
                  {isTa ? row.tamilWaterNote : row.waterNote}
                </p>
              </div>
              <div className="pt-2 border-t border-parchment-200 text-xs font-mono font-bold text-leaf-800">
                ~₹{fmt(row.projectedNetProfitPerAcreInr)}{tr(language, 'common.perAcre')}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Market Timing + Insurance Event Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 almanac-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-serif font-bold text-loam-900 flex items-center gap-2">
              <Store className="w-5 h-5 text-harvest-600" />
              {tr(language, 'econ.marketTitle')}
            </h2>
            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
              market.spoilageRisk === 'High'
                ? 'bg-rose-100 text-rose-800 border-rose-300'
                : market.spoilageRisk === 'Moderate'
                ? 'bg-harvest-100 text-harvest-600 border-harvest-300'
                : 'bg-leaf-100 text-leaf-800 border-leaf-300'
            }`}>
              {tr(language, 'econ.spoilageRisk', { risk: tr(language, `res.rating${market.spoilageRisk === 'Moderate' ? 'Medium' : market.spoilageRisk}` as TranslationKey) })}
            </span>
          </div>

          <div className="rounded-2xl bg-parchment-100 border border-parchment-300 p-3">
            <svg viewBox="0 0 340 118" className="w-full h-28">
              <polyline fill="none" stroke="#b87d14" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={pts} />
              {market.trend.map((p, i) => {
                const x = 30 + (i / (market.trend.length - 1)) * 280;
                const y = 92 - ((p.pricePerTonne - minP) / (maxP - minP || 1)) * 68;
                return (
                  <g key={i}>
                    <circle cx={x} cy={y} r="4.5" fill="#2e6b25" stroke="#fdfbf6" strokeWidth="2" />
                    <text x={x} y={110} textAnchor="middle" fontSize="9" fill="#664f38">
                      {weekLabel(p.week)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-white border border-parchment-300">
              <div className="text-loam-500">{tr(language, 'econ.sellAtHarvest')}</div>
              <div className="font-mono text-base font-bold text-loam-900">₹{fmt(market.sellNowRevenueInr)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-parchment-300">
              <div className="text-loam-500">{tr(language, 'econ.storeThreeWks')}</div>
              <div className={`font-mono text-base font-bold ${market.extraGainInr > 0 ? 'text-leaf-700' : 'text-terra-600'}`}>
                ₹{fmt(market.storeThreeWeeksRevenueInr)}
              </div>
            </div>
          </div>

          <p className="text-xs text-loam-700 bg-white rounded-xl p-3 border border-parchment-300 flex items-start gap-2">
            <TrendingUp className="w-4 h-4 text-harvest-600 shrink-0 mt-0.5" />
            <span>{isTa ? market.tamilRecommendation : market.recommendation}</span>
          </p>
        </section>

        <section className="lg:col-span-5 almanac-card rounded-3xl p-5 space-y-3">
          <h2 className="text-lg font-serif font-bold text-loam-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-terra-600" />
            {tr(language, 'econ.insuranceTitle')}
          </h2>
          <p className="text-xs text-loam-600">{tr(language, 'econ.insuranceSub')}</p>

          <form onSubmit={handleLogEvent} className="space-y-2">
            <select
              value={evType}
              onChange={e => setEvType(e.target.value as InsuranceEventLog['type'])}
              className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 text-xs font-semibold"
            >
              {(['Extreme Rain', 'Drought Spell', 'Heatwave', 'Disease Outbreak', 'Pest Damage'] as const).map(et => (
                <option key={et} value={et}>{tr(language, `eventType.${et}` as TranslationKey)}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder={tr(language, 'econ.eventPlaceholder')}
                value={evSummary}
                onChange={e => setEvSummary(e.target.value)}
                className="flex-1 touch-target px-3 rounded-xl bg-white border border-parchment-300 text-xs"
              />
              <button type="submit" className="tap-spring px-3.5 rounded-xl bg-loam-800 text-white text-xs font-bold inline-flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> {tr(language, 'common.log')}
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {plotLogs.length === 0 && (
              <div className="text-xs text-loam-500 italic py-2">{tr(language, 'econ.noEvents')}</div>
            )}
            {plotLogs.map(ev => (
              <div key={ev.id} className="rounded-xl p-2.5 bg-white border border-parchment-300 text-xs">
                <div className="flex justify-between font-bold text-loam-900">
                  <span className="inline-flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-terra-500" />
                    {tr(language, `eventType.${ev.type}` as TranslationKey)}
                  </span>
                  <span className="font-mono text-[10px] text-loam-500">{ev.date}</span>
                </div>
                <p className="text-loam-600 text-[11px] mt-0.5">{ev.summary}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
