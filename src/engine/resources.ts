// FieldPulse Engine 3: Precision Water, Power-Aware Pump Runtime & Split-Dose NPK Optimizer
// Uses FAO-56 (ETc = ETo × Kc) with aquifer sustainable caps and practical pump/power units.

import { IRRIGATION_EFFICIENCY, POWER_WINDOWS } from '../data/agronomyData.ts';
import type {
  CropProfile,
  DistrictProfile,
  FarmPlot,
  NpkSplitDose,
  PhenologyStageId,
  PumpSizeHp,
  SoilProfile,
  WeatherDay,
} from '../types/fieldpulse.ts';

// Typical discharge rate (Liters/minute) for standard electric agricultural pumps
export const PUMP_DISCHARGE_LPM: Record<PumpSizeHp, number> = {
  3: 240,   // ~14,400 L/hr
  5: 420,   // ~25,200 L/hr
  7.5: 620, // ~37,200 L/hr
};

export interface IrrigationPlanResult {
  etoMmDay: number;
  kcCurrent: number;
  etcMmDay: number;
  effectiveRainMmDay: number;
  soilBufferMmDay: number;
  rawShortfallMmDay: number;
  sustainableCapMmDay: number;
  recommendedNetMmDay: number;
  grossAppliedMmDay: number; // Adjusted for irrigation method efficiency (flood vs drip)
  litersPerAcreDay: number;
  totalPlotLitersDay: number;
  pumpRuntimeMinutes: number;
  waterAdequacyPct: number;
  isWaterCapped: boolean;
  dripSavingsPctVsCurrent: number;
  dripLitersSavedPerDayAcre: number;
  weeklySchedule: Array<{
    dayName: string;
    dateLabel: string;
    rainMm: number;
    irrigateNetMm: number;
    grossLitersPlot: number;
    runtimeMinutes: number;
    powerSlot: string;
    actionNote: string;
    tamilActionNote: string;
  }>;
}

export interface NutrientPlanResult {
  activeSplit: NpkSplitDose;
  adjustedN: number;
  adjustedP: number;
  adjustedK: number;
  estimatedUreaBagsPerAcre: number; // 45 kg bag, 46% N
  rainWashoffWarning: boolean;
  rainWashoffText: string;
  tamilRainWashoffText: string;
  ureaKgSavedVsBlanket: number;
  costSavedInrPerAcre: number;
  organicNudge: string;
}

export interface ResourceSavingsSummary {
  waterSavedLitersSeason: number;
  powerSavedKwhSeason: number;
  fertilizerSavedKgSeason: number;
  moneySavedInrSeason: number;
}

export function computeIrrigationPlan(
  crop: CropProfile,
  district: DistrictProfile,
  soil: SoilProfile,
  plot: FarmPlot,
  kcCurrent: number,
  forecast: WeatherDay[]
): IrrigationPlanResult {
  const today = forecast[0];
  const etoMmDay = today.etoMm;
  const etcMmDay = Math.round(etoMmDay * kcCurrent * 10) / 10;

  const effectiveRainMmDay = Math.round(Math.max(0, today.rainMm * 0.72) * 10) / 10;
  const soilBufferMmDay = Math.round(Math.min(1.6, soil.availableWaterCapacityMmPerM * 0.0085) * 10) / 10;

  const rawShortfallMmDay = Math.round(Math.max(0, etcMmDay - effectiveRainMmDay - soilBufferMmDay) * 10) / 10;
  const sustainableCapMmDay = district.sustainableDailyCapMm;
  const isWaterCapped = rawShortfallMmDay > sustainableCapMmDay;
  const recommendedNetMmDay = Math.round(Math.min(rawShortfallMmDay, sustainableCapMmDay) * 10) / 10;

  // Apply irrigation method efficiency (1 mm over 1 acre = 4,047 L)
  const methodInfo = IRRIGATION_EFFICIENCY[plot.irrigationMethod];
  const grossAppliedMmDay = Math.round((recommendedNetMmDay / methodInfo.efficiency) * 10) / 10;
  const litersPerAcreDay = Math.round(grossAppliedMmDay * 4047);
  const totalPlotLitersDay = Math.round(litersPerAcreDay * plot.acreage);

  const pumpLpm = PUMP_DISCHARGE_LPM[plot.pumpSizeHp];
  const pumpRuntimeMinutes = totalPlotLitersDay > 0 ? Math.round(totalPlotLitersDay / pumpLpm) : 0;

  // Actual seasonal water adequacy ratio based on farmer's supply slider + rain + soil
  const suppliedNet = (effectiveRainMmDay + soilBufferMmDay + recommendedNetMmDay) * plot.waterSupplyFactor;
  const waterAdequacyPct = Math.round((suppliedNet / (etcMmDay || 1)) * 100);

  // Drip comparison savings
  const dripGrossMm = recommendedNetMmDay / IRRIGATION_EFFICIENCY.drip.efficiency;
  const dripLitersAcre = Math.round(dripGrossMm * 4047);
  const dripLitersSavedPerDayAcre = Math.max(0, litersPerAcreDay - dripLitersAcre);
  const dripSavingsPctVsCurrent =
    litersPerAcreDay > 0 ? Math.round((dripLitersSavedPerDayAcre / litersPerAcreDay) * 100) : 0;

  // 7-day power-schedule-aware irrigation plan
  const powerSlot = POWER_WINDOWS[plot.powerWindow].hoursText;
  const tamilPowerSlot = POWER_WINDOWS[plot.powerWindow].tamil;
  const weeklySchedule = forecast.slice(0, 7).map((day, idx) => {
    const dayEtc = day.etoMm * kcCurrent;
    const dayEffRain = day.rainMm * 0.72;
    const skipForRain = day.rainMm >= 7;
    const isRestInterval = plot.irrigationMethod !== 'drip' && idx % 2 === 1 && recommendedNetMmDay < 5.5;

    const rawNeed = skipForRain || isRestInterval ? 0 : Math.min(sustainableCapMmDay, Math.max(0, dayEtc - dayEffRain - soilBufferMmDay * 0.7));
    // Slight pulse multiplier on alternate-day flood/furrow schedules to maintain root zone balance
    const intervalMult = plot.irrigationMethod === 'drip' || rawNeed === 0 ? 1 : 1.45;
    const netMm = Math.round(Math.min(sustainableCapMmDay * 1.45, rawNeed * intervalMult) * 10) / 10;
    const grossLiters = Math.round((netMm / methodInfo.efficiency) * 4047 * plot.acreage);
    const runtime = grossLiters > 0 ? Math.round(grossLiters / pumpLpm) : 0;

    let actionNote = `Run pump during ${powerSlot}`;
    let tamilActionNote = `${tamilPowerSlot} நேரத்தில் மோட்டாரை இயக்கவும்`;
    if (skipForRain) {
      actionNote = `Skip pump — rain covers moisture (~${day.rainMm} mm)`;
      tamilActionNote = `மழை (~${day.rainMm} மி.மீ) ஈரத்தைக் கொடுக்கும் — மோட்டார் தேவையில்லை`;
    } else if (isRestInterval) {
      actionNote = 'Soil aeration rest day — saves electricity';
      tamilActionNote = 'மண் காற்றோட்ட ஓய்வு நாள் — மின்சாரம் சேமிப்பு';
    } else if (plot.irrigationMethod === 'drip') {
      actionNote = `Short drip pulse inside ${powerSlot}`;
      tamilActionNote = `${tamilPowerSlot} நேரத்தில் குறுகிய சொட்டு நீர்`;
    }

    return {
      dayName: day.dayName,
      dateLabel: day.dateLabel,
      rainMm: day.rainMm,
      irrigateNetMm: netMm,
      grossLitersPlot: grossLiters,
      runtimeMinutes: runtime,
      powerSlot,
      actionNote,
      tamilActionNote
    };
  });

  return {
    etoMmDay,
    kcCurrent,
    etcMmDay,
    effectiveRainMmDay,
    soilBufferMmDay,
    rawShortfallMmDay,
    sustainableCapMmDay,
    recommendedNetMmDay,
    grossAppliedMmDay,
    litersPerAcreDay,
    totalPlotLitersDay,
    pumpRuntimeMinutes,
    waterAdequacyPct,
    isWaterCapped,
    dripSavingsPctVsCurrent,
    dripLitersSavedPerDayAcre,
    weeklySchedule
  };
}

/**
 * Split-dose N-P-K fertilizer optimizer adjusted for optional Soil Health Card + 48h rain washoff guard.
 */
export function computeNutrientPlan(
  crop: CropProfile,
  plot: FarmPlot,
  stageId: PhenologyStageId,
  forecast: WeatherDay[]
): NutrientPlanResult {
  // Match closest split dose for active growth stage
  const stageOrder: PhenologyStageId[] = ['seed', 'sprout', 'vegetative', 'flowering', 'filling', 'harvest'];
  const idx = stageOrder.indexOf(stageId);
  const activeSplit =
    crop.npkSplits.find(s => s.stageId === stageId) ??
    crop.npkSplits.find(s => stageOrder.indexOf(s.stageId) >= idx) ??
    crop.npkSplits[crop.npkSplits.length - 1];

  const shc = plot.soilHealthCard;
  const factor = (rating?: 'Low' | 'Medium' | 'High') =>
    rating === 'Low' ? 1.15 : rating === 'High' ? 0.72 : 1.0;

  const adjustedN = Math.round(activeSplit.nKgPerAcre * factor(shc?.nitrogen));
  const adjustedP = Math.round(activeSplit.pKgPerAcre * factor(shc?.phosphorus));
  const adjustedK = Math.round(activeSplit.kKgPerAcre * factor(shc?.potassium));

  // Urea is 46% N; 1 bag = 45 kg (~₹266 subsidized / ₹320 effective retail)
  const totalUreaKgThisCrop = Math.round(
    crop.npkSplits.reduce((sum, s) => sum + s.nKgPerAcre * factor(shc?.nitrogen), 0) / 0.46
  );
  const estimatedUreaBagsPerAcre = Math.round((adjustedN / 0.46 / 45) * 10) / 10;

  const ureaKgSavedVsBlanket = Math.max(0, Math.round(crop.standardPracticeUreaKgAcre - totalUreaKgThisCrop));
  const costSavedInrPerAcre = Math.round(ureaKgSavedVsBlanket * 14); // effective urea + handling savings proxy

  const upcomingRain48h = (forecast[0]?.rainMm ?? 0) + (forecast[1]?.rainMm ?? 0);
  const rainWashoffWarning = upcomingRain48h >= 12 || (forecast[1]?.rainProbPct ?? 0) >= 70;
  const rainWashoffText = rainWashoffWarning
    ? `Hold urea top-dressing! ~${Math.round(upcomingRain48h)} mm rain expected in 48 hrs — fertilizer will wash away.`
    : 'No heavy rain wash-off expected in the next 48 hours. Safe to apply when soil is lightly moist.';
  const tamilRainWashoffText = rainWashoffWarning
    ? `யூரியா மேலுரத்தை நிறுத்தி வைக்கவும்! 48 மணி நேரத்தில் ~${Math.round(upcomingRain48h)} மி.மீ மழை வாய்ப்பு — உரம் அடித்துச் செல்லப்படும்.`
    : 'அடுத்த 48 மணி நேரத்தில் கனமழை வாய்ப்பில்லை. லேசான ஈரத்தில் உரம் இட பாதுகாப்பானது.';

  return {
    activeSplit,
    adjustedN,
    adjustedP,
    adjustedK,
    estimatedUreaBagsPerAcre,
    rainWashoffWarning,
    rainWashoffText,
    tamilRainWashoffText,
    ureaKgSavedVsBlanket,
    costSavedInrPerAcre,
    organicNudge: activeSplit.organicTip
  };
}

/**
 * Estimates cumulative seasonal resource savings vs. blanket flood & urea practice.
 */
export function computeResourceSavings(
  crop: CropProfile,
  plot: FarmPlot,
  irrigation: IrrigationPlanResult,
  nutrient: NutrientPlanResult
): ResourceSavingsSummary {
  const methodEff = IRRIGATION_EFFICIENCY[plot.irrigationMethod].efficiency;
  const standardGrossMm = crop.standardPracticeWaterMmSeason;
  const optimizedGrossMm = Math.min(standardGrossMm, (crop.standardPracticeWaterMmSeason * 0.58) / methodEff * 0.78);
  const savedMm = Math.max(80, Math.round(standardGrossMm - optimizedGrossMm));
  const waterSavedLitersSeason = Math.round(savedMm * 4047 * plot.acreage);

  // Pump energy saved: kW = HP * 0.746
  const pumpKw = plot.pumpSizeHp * 0.746;
  const hoursSaved = waterSavedLitersSeason / (PUMP_DISCHARGE_LPM[plot.pumpSizeHp] * 60);
  const powerSavedKwhSeason = Math.round(hoursSaved * pumpKw);

  const fertilizerSavedKgSeason = Math.round(nutrient.ureaKgSavedVsBlanket * plot.acreage);
  const electricityDieselValue = powerSavedKwhSeason * 6.5; // realistic farm pump/diesel equivalent
  const fertilizerValue = nutrient.costSavedInrPerAcre * plot.acreage;
  const moneySavedInrSeason = Math.round(electricityDieselValue + fertilizerValue);

  return {
    waterSavedLitersSeason,
    powerSavedKwhSeason,
    fertilizerSavedKgSeason,
    moneySavedInrSeason
  };
}
