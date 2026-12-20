// FieldPulse Engine 4: Yield Gap Forecasting, Farm Economics, Break-Even & Crop Suitability
// Grounded in FAO-33 Ky yield response equation + practical smallholder P&L math.

import { buildMarketPriceTrend } from '../data/sampleData.ts';
import type {
  CropProfile,
  DistrictProfile,
  FarmPlot,
  WaterBudget,
} from '../types/fieldpulse.ts';

export interface YieldGapReport {
  potentialTonnesPerAcre: number;
  forecastTonnesPerAcre: number;
  totalPlotForecastTonnes: number;
  lostWaterTonnesPerAcre: number;
  lostNutrientHeatTonnesPerAcre: number;
  atRiskDiseaseTonnesPerAcre: number;
  summaryLine: string;
  tamilSummaryLine: string;
}

export interface EconomicsReport {
  acreage: number;
  marketPricePerTonne: number;
  grossRevenueInr: number;
  costs: {
    seeds: number;
    fertilizer: number;
    protection: number;
    labor: number;
    irrigation: number;
    transport: number;
    total: number;
  };
  netProfitInr: number;
  profitPerAcreInr: number;
  roiPct: number;
  breakEvenPricePerTonne: number;
  breakEvenPricePerQuintal: number;
  isProfitable: boolean;
}

export interface CropSuitabilityRow {
  crop: CropProfile;
  fitScore: number; // 0..100
  fitBadge: 'Best Match' | 'Good Option' | 'Water Risky';
  waterNote: string;
  tamilWaterNote: string;
  projectedNetProfitPerAcreInr: number;
}

export interface MarketTimingComparison {
  trend: Array<{ week: string; pricePerTonne: number; note: string }>;
  sellNowRevenueInr: number;
  storeThreeWeeksRevenueInr: number;
  storageCostAndLossInr: number;
  extraGainInr: number;
  recommendation: string;
  tamilRecommendation: string;
  spoilageRisk: 'Low' | 'Moderate' | 'High';
}

export function computeYieldGap(
  crop: CropProfile,
  plot: FarmPlot,
  waterAdequacyPct: number,
  nutrientScore: number,
  heatScore: number,
  peakDiseaseRiskScore: number
): YieldGapReport {
  const potential = crop.baseYieldTonnesPerAcre;

  // Water deficit penalty via FAO-33 Ky
  const deficitFrac = Math.max(0, 1 - Math.min(1, waterAdequacyPct / 100));
  const excessPenalty = waterAdequacyPct > 115 ? Math.min(0.28, (waterAdequacyPct - 115) * 0.0065) : 0;
  const waterLossFrac = Math.min(0.55, crop.kyFactor * deficitFrac * 0.72 + excessPenalty);

  // Nutrient & heat loss
  const nutrientLossFrac = nutrientScore < 82 ? Math.min(0.18, (82 - nutrientScore) * 0.0032) : 0;
  const heatLossFrac = heatScore < 82 ? Math.min(0.16, (82 - heatScore) * 0.003) : 0;

  // Disease loss *at risk if left untreated* (scales with forecast risk)
  const diseaseAtRiskFrac = peakDiseaseRiskScore >= 56 ? Math.min(0.26, ((peakDiseaseRiskScore - 42) / 100) * 0.45) : peakDiseaseRiskScore >= 34 ? 0.03 : 0;

  const lostWater = Math.round(potential * waterLossFrac * 100) / 100;
  const lostNutHeat = Math.round(potential * (nutrientLossFrac + heatLossFrac) * 100) / 100;
  const atRiskDisease = Math.round(potential * diseaseAtRiskFrac * 100) / 100;

  const forecast = Math.max(0.2, Math.round((potential - lostWater - lostNutHeat - atRiskDisease) * 100) / 100);
  const totalPlotForecastTonnes = Math.round(forecast * plot.acreage * 100) / 100;

  const summaryLine = `Potential ${potential} t/ac → Forecast ${forecast} t/ac (${lostWater} t water, ${lostNutHeat} t soil/heat, ${atRiskDisease} t disease at risk).`;
  const tamilSummaryLine = `முழு திறன் ${potential} டன்/ஏக்கர் → கணிப்பு ${forecast} டன்/ஏக்கர் (நீர் ${lostWater} டன், மண்/வெப்பம் ${lostNutHeat} டன், நோய் அபாயம் ${atRiskDisease} டன்).`;

  return {
    potentialTonnesPerAcre: potential,
    forecastTonnesPerAcre: forecast,
    totalPlotForecastTonnes,
    lostWaterTonnesPerAcre: lostWater,
    lostNutrientHeatTonnesPerAcre: lostNutHeat,
    atRiskDiseaseTonnesPerAcre: atRiskDisease,
    summaryLine,
    tamilSummaryLine
  };
}

export function computeFarmEconomics(
  crop: CropProfile,
  plot: FarmPlot,
  yieldReport: YieldGapReport
): EconomicsReport {
  const acre = plot.acreage;
  const base = crop.costsPerAcre;
  const ov = plot.expensesOverride ?? {};

  const seeds = Math.round((ov.seeds ?? base.seeds) * acre);
  const fertilizer = Math.round((ov.fertilizer ?? base.fertilizer) * acre);
  const protection = Math.round((ov.protection ?? base.protection) * acre);
  const labor = Math.round((ov.labor ?? base.labor) * acre);
  const irrigation = Math.round((ov.irrigation ?? base.irrigation) * acre);
  const transport = Math.round((ov.transport ?? base.transport) * acre);
  const total = seeds + fertilizer + protection + labor + irrigation + transport;

  const marketPricePerTonne = plot.marketPriceOverride ?? crop.defaultPricePerTonne;
  const grossRevenueInr = Math.round(yieldReport.totalPlotForecastTonnes * marketPricePerTonne);
  const netProfitInr = grossRevenueInr - total;
  const profitPerAcreInr = Math.round(netProfitInr / (acre || 1));
  const roiPct = total > 0 ? Math.round((netProfitInr / total) * 100) : 0;

  const breakEvenPricePerTonne =
    yieldReport.totalPlotForecastTonnes > 0
      ? Math.round(total / yieldReport.totalPlotForecastTonnes)
      : 0;

  return {
    acreage: acre,
    marketPricePerTonne,
    grossRevenueInr,
    costs: { seeds, fertilizer, protection, labor, irrigation, transport, total },
    netProfitInr,
    profitPerAcreInr,
    roiPct,
    breakEvenPricePerTonne,
    breakEvenPricePerQuintal: Math.round(breakEvenPricePerTonne / 10),
    isProfitable: netProfitInr >= 0
  };
}

/**
 * Pre-sowing Crop Suitability Comparator ranked by district fit, water budget & profit.
 */
export function compareCropSuitability(
  crops: CropProfile[],
  district: DistrictProfile,
  waterBudget: WaterBudget
): CropSuitabilityRow[] {
  return crops
    .map(crop => {
      let score = 62;
      if (district.recommendedCropIds.includes(crop.id)) score += 20;

      let waterNote = 'Matches moderate irrigation comfortably';
      let tamilWaterNote = 'மிதமான நீர்ப்பாசனத்திற்கு நன்றாகப் பொருந்தும்';
      if (waterBudget === 'tight') {
        if (crop.waterNeedClass === 'Low') {
          score += 20;
          waterNote = 'Ideal for tight borewells — low water use';
          tamilWaterNote = 'குறைந்த நீர் ஆழ்துளைக்கு சிறந்தது — சிக்கனமான பயிர்';
        } else if (crop.waterNeedClass === 'Medium') {
          score += 4;
          waterNote = 'Best with drip irrigation + mulch';
          tamilWaterNote = 'சொட்டு நீர் மற்றும் மூடாக்குடன் சிறந்தது';
        } else {
          score -= 30;
          waterNote = 'High risk of borewell drying mid-season';
          tamilWaterNote = 'நடு பருவத்தில் கிணறு வற்றும் அதிக அபாயம்';
        }
      } else if (waterBudget === 'abundant') {
        if (crop.waterNeedClass === 'High') score += 10;
        waterNote = 'Water supply supports full yield potential';
        tamilWaterNote = 'முழு மகசூலுக்கும் நீர் போதுமானதாக உள்ளது';
      } else {
        if (crop.waterNeedClass === 'High' && district.cgwbCategory === 'Over-Exploited') {
          score -= 18;
          waterNote = 'Avoid flood irrigation in stressed aquifer';
          tamilWaterNote = 'அதிக சுரண்டல் பகுதியில் வெள்ளப் பாசனத்தைத் தவிர்க்கவும்';
        }
      }

      if (crop.droughtResilience === 'High' && waterBudget !== 'abundant') score += 8;
      score = Math.max(20, Math.min(98, Math.round(score)));

      const fitBadge: CropSuitabilityRow['fitBadge'] =
        score >= 76 ? 'Best Match' : score >= 54 ? 'Good Option' : 'Water Risky';

      const costPerAcre =
        crop.costsPerAcre.seeds +
        crop.costsPerAcre.fertilizer +
        crop.costsPerAcre.protection +
        crop.costsPerAcre.labor +
        crop.costsPerAcre.irrigation +
        crop.costsPerAcre.transport;

      const yieldPenalty = fitBadge === 'Water Risky' ? 0.78 : 0.94;
      const rev = crop.baseYieldTonnesPerAcre * yieldPenalty * crop.defaultPricePerTonne;
      const projectedNetProfitPerAcreInr = Math.round(rev - costPerAcre);

      return { crop, fitScore: score, fitBadge, waterNote, tamilWaterNote, projectedNetProfitPerAcreInr };
    })
    .sort((a, b) => b.fitScore - a.fitScore);
}

/**
 * Market Timing & Post-Harvest Storage Loss Guard.
 */
export function evaluateMarketTiming(
  crop: CropProfile,
  totalTonnes: number,
  currentPricePerTonne: number
): MarketTimingComparison {
  const trend = buildMarketPriceTrend(currentPricePerTonne);
  const sellNowRevenueInr = Math.round(totalTonnes * trend[0].pricePerTonne);

  const spoilageRisk: MarketTimingComparison['spoilageRisk'] =
    crop.storageDaysSafe <= 10 ? 'High' : crop.storageDaysSafe <= 120 ? 'Moderate' : 'Low';

  const lossRate = spoilageRisk === 'High' ? 0.22 : spoilageRisk === 'Moderate' ? 0.035 : 0.015;
  const storageFeeInr = Math.round(totalTonnes * (spoilageRisk === 'High' ? 2200 : 480));
  const storeGross = Math.round(totalTonnes * (1 - lossRate) * trend[3].pricePerTonne);
  const storageCostAndLossInr = Math.round(totalTonnes * lossRate * trend[3].pricePerTonne + storageFeeInr);
  const storeThreeWeeksRevenueInr = storeGross - storageFeeInr;
  const extraGainInr = storeThreeWeeksRevenueInr - sellNowRevenueInr;

  const recommendation =
    spoilageRisk === 'High'
      ? `Sell quickly at harvest! ${crop.name} spoils rapidly (safe ~${crop.storageDaysSafe} days without cold storage).`
      : extraGainInr > 0
      ? `Dry to ≤${crop.harvestMoistureTargetPct}% moisture & store 3 weeks to earn roughly ₹${extraGainInr.toLocaleString()} extra (est.).`
      : 'Sell immediately after harvest — expected price rise does not beat storage cost & loss.';

  const tamilRecommendation =
    spoilageRisk === 'High'
      ? `அறுவடைக்குப் பின் உடனே விற்கவும்! ${crop.tamilName} விரைவில் கெடும் (~${crop.storageDaysSafe} நாட்கள் மட்டுமே).`
      : extraGainInr > 0
      ? `${crop.harvestMoistureTargetPct}% ஈரத்திற்குக் காயவைத்து 3 வாரம் சேமித்தால் ~₹${extraGainInr.toLocaleString()} கூடுதல் லாபம் கிடைக்கும்.`
      : 'அறுவடைக்குப் பின் உடனே விற்கவும் — சேமிப்பு செலவை விலை உயர்வு ஈடுகட்டாது.';

  return {
    trend,
    sellNowRevenueInr,
    storeThreeWeeksRevenueInr,
    storageCostAndLossInr,
    extraGainInr,
    recommendation,
    tamilRecommendation,
    spoilageRisk
  };
}
