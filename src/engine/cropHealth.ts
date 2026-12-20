// FieldPulse Engine 1: Phenology & Multi-Factor Crop Health Monitoring
// Pure functions — zero UI dependencies.

import type {
  CropProfile,
  FarmPlot,
  HealthState,
  PhenologyStageId,
  WeatherDay,
} from '../types/fieldpulse.ts';

export interface PhenologyStatus {
  daysSinceSowing: number;
  progressPct: number;
  stageId: PhenologyStageId;
  stageLabel: string;
  tamilStageLabel: string;
  stageIndex: number; // 0..5
  kcCurrent: number;
  isCriticalWindow: boolean;
  criticalWindowNote: string;
  tamilCriticalWindowNote: string;
  daysToHarvest: number;
}

export interface CropHealthReport {
  overallScore: number; // 0..100
  state: HealthState;
  tamilState: string;
  waterScore: number;
  heatScore: number;
  nutrientScore: number;
  diseaseScore: number;
  primaryIssue: string;
  tamilPrimaryIssue: string;
  plainSummary: string;
  tamilSummary: string;
  visualFlags: {
    wilted: boolean;
    waterlogged: boolean;
    yellowed: boolean;
    spotted: boolean;
  };
}

export const PHENOLOGY_STAGES: Array<{ id: PhenologyStageId; label: string; tamil: string; maxPct: number }> = [
  { id: 'seed', label: 'Seed & Germination', tamil: 'விதை & முளைப்பு', maxPct: 10 },
  { id: 'sprout', label: 'Sprout / Seedling', tamil: 'நாற்று நிலை', maxPct: 24 },
  { id: 'vegetative', label: 'Vegetative Growth', tamil: 'தழை வளர்ச்சி', maxPct: 50 },
  { id: 'flowering', label: 'Flowering / Reproductive', tamil: 'பூக்கும் / முக்கிய நிலை', maxPct: 72 },
  { id: 'filling', label: 'Grain / Fruit Filling', tamil: 'காய் / மணி பிடிக்கும் நிலை', maxPct: 90 },
  { id: 'harvest', label: 'Harvest Ready', tamil: 'அறுவடைத் தயார்', maxPct: 100 }
];

export function computePhenology(crop: CropProfile, sowingDate: string, refDate: Date = new Date()): PhenologyStatus {
  const sowMs = new Date(sowingDate).getTime();
  const safeNow = refDate.getTime();
  const rawDays = Number.isFinite(sowMs) ? Math.floor((safeNow - sowMs) / 86_400_000) : 30;
  const daysSinceSowing = Math.max(0, Math.min(crop.durationDays + 15, rawDays));
  const progressPct = Math.max(0, Math.min(100, Math.round((daysSinceSowing / crop.durationDays) * 100)));

  let stageIndex = PHENOLOGY_STAGES.findIndex(s => progressPct <= s.maxPct);
  if (stageIndex === -1) stageIndex = 5;
  const stage = PHENOLOGY_STAGES[stageIndex];

  // Map 6 phenology stages to 4 FAO-56 Kc phases
  let kcCurrent = crop.kcByPhase.mid;
  if (stageIndex === 0) kcCurrent = crop.kcByPhase.initial;
  else if (stageIndex === 1) kcCurrent = Math.round(((crop.kcByPhase.initial + crop.kcByPhase.dev) / 2) * 100) / 100;
  else if (stageIndex === 2) kcCurrent = crop.kcByPhase.dev;
  else if (stageIndex === 3 || stageIndex === 4) kcCurrent = crop.kcByPhase.mid;
  else kcCurrent = crop.kcByPhase.late;

  const isCriticalWindow = stage.id === 'flowering' || stage.id === 'filling';
  const criticalWindowNote = isCriticalWindow
    ? 'Critical Yield Window: water deficit or untreated disease now causes the steepest permanent yield loss.'
    : stage.id === 'seed' || stage.id === 'sprout'
    ? 'Establishment Window: avoid waterlogging and keep topsoil evenly damp.'
    : stage.id === 'harvest'
    ? 'Final Maturity: taper irrigation to protect grain/fruit quality and easy drying.'
    : 'Canopy Building: balance nitrogen and check undersides of leaves weekly.';

  const tamilCriticalWindowNote = isCriticalWindow
    ? 'முக்கிய மகசூல் காலம்: இப்போது நீர் குறைவு அல்லது நோய் வந்தால் அதிக மகசூல் இழப்பு ஏற்படும்.'
    : stage.id === 'seed' || stage.id === 'sprout'
    ? 'நிலைப்பாட்டு காலம்: நீர் தேக்கத்தைத் தவிர்த்து மேல் மண்ணை ஈரமாக வைக்கவும்.'
    : stage.id === 'harvest'
    ? 'அறுவடைத் தயார் நிலை: தரத்தைப் பாதுகாக்க பாசனத்தைக் குறைக்கவும்.'
    : 'தழை வளர்ச்சி காலம்: நைட்ரஜனைச் சமநிலையாக இட்டு இலைகளின் கீழ் வாரம் ஒருமுறை பார்க்கவும்.';

  return {
    daysSinceSowing,
    progressPct,
    stageId: stage.id,
    stageLabel: stage.label,
    tamilStageLabel: stage.tamil,
    stageIndex,
    kcCurrent,
    isCriticalWindow,
    criticalWindowNote,
    tamilCriticalWindowNote,
    daysToHarvest: Math.max(0, crop.durationDays - daysSinceSowing)
  };
}

export function evaluateCropHealth(
  crop: CropProfile,
  plot: FarmPlot,
  waterAdequacyPct: number,
  todayWeather: WeatherDay,
  peakDiseaseRiskScore: number
): CropHealthReport {
  const obs = new Set(plot.observations);

  // 1. Water Score (0-100)
  let waterScore = 100;
  if (waterAdequacyPct < 90) waterScore = Math.max(18, Math.round(100 - (90 - waterAdequacyPct) * 1.9));
  else if (waterAdequacyPct > 112) waterScore = Math.max(25, Math.round(100 - (waterAdequacyPct - 112) * 1.7));

  if (obs.has('cracked-soil')) waterScore = Math.min(waterScore, 52);
  if (obs.has('curled-tips')) waterScore = Math.min(waterScore, 64);
  if (obs.has('standing-water')) waterScore = Math.min(waterScore, crop.isPaddy ? 82 : 45);

  // 2. Heat / Thermal Score (0-100)
  const [optMin, optMax] = crop.optimalTempRangeC;
  let heatScore = 96;
  if (todayWeather.tempMaxC > optMax) heatScore = Math.max(30, 96 - (todayWeather.tempMaxC - optMax) * 11);
  else if (todayWeather.tempMinC < optMin) heatScore = Math.max(40, 96 - (optMin - todayWeather.tempMinC) * 9);

  // 3. Nutrient / Leaf Vigor Score (0-100)
  let nutrientScore = 92;
  if (obs.has('yellow-lower-leaves')) nutrientScore -= 38;
  if (plot.soilHealthCard?.nitrogen === 'Low') nutrientScore -= 14;
  if (plot.soilHealthCard?.potassium === 'Low') nutrientScore -= 8;
  if (plot.soilHealthCard && (plot.soilHealthCard.ph < 5.8 || plot.soilHealthCard.ph > 8.2)) nutrientScore -= 12;
  nutrientScore = Math.max(25, nutrientScore);

  // 4. Disease / Pest Pressure Score (100 = clean, low = severe risk)
  let diseaseScore = Math.max(15, 100 - Math.round(peakDiseaseRiskScore * 0.78));
  if (obs.has('leaf-spots')) diseaseScore = Math.min(diseaseScore, 54);
  if (obs.has('sticky-residue')) diseaseScore = Math.min(diseaseScore, 52);
  if (obs.has('stem-holes')) diseaseScore = Math.min(diseaseScore, 42);
  if (obs.has('sudden-wilt')) diseaseScore = Math.min(diseaseScore, 34);

  // Weighted composite (weighted toward the weakest critical factor so emergencies aren't averaged away!)
  const avg = waterScore * 0.34 + diseaseScore * 0.30 + nutrientScore * 0.18 + heatScore * 0.18;
  const weakest = Math.min(waterScore, diseaseScore, nutrientScore, heatScore);
  const overallScore = Math.round(avg * 0.65 + weakest * 0.35);

  let state: HealthState = 'Thriving';
  let tamilState = 'நலமாக உள்ளது';
  if (overallScore < 48 || weakest < 38) {
    state = 'Critical';
    tamilState = 'அவசர நிலை';
  } else if (overallScore < 66 || weakest < 54) {
    state = 'At Risk';
    tamilState = 'ஆபத்து நிலை';
  } else if (overallScore < 82) {
    state = 'Needs Attention';
    tamilState = 'கவனம் தேவை';
  }

  // Identify primary driver
  const factors = [
    {
      key: 'water',
      score: waterScore,
      label: waterAdequacyPct > 112 || obs.has('standing-water') ? 'Waterlogging & Root Hypoxia' : 'Water Deficit Stress',
      taLabel: waterAdequacyPct > 112 || obs.has('standing-water') ? 'நீர் தேக்கம் மற்றும் வேரழுகல் அபாயம்' : 'நீர் பற்றாக்குறை அழுத்தம்',
    },
    { key: 'disease', score: diseaseScore, label: 'Active Pest / Disease Pressure', taLabel: 'பூச்சி / நோய் தாக்குதல் அழுத்தம்' },
    { key: 'nutrient', score: nutrientScore, label: 'Leaf Vigor / Nitrogen Deficiency', taLabel: 'இலை ஊட்டம் / நைட்ரஜன் குறைவு' },
    { key: 'heat', score: heatScore, label: 'Heat / Thermal Stress', taLabel: 'வெப்ப அழுத்தம்' }
  ].sort((a, b) => a.score - b.score);

  const primary = factors[0].score >= 82 ? 'Balanced Field Conditions' : factors[0].label;
  const tamilPrimary = factors[0].score >= 82 ? 'சமநிலையான வயல் நிலை' : factors[0].taLabel;

  let plainSummary = `${crop.name} looks healthy and vigorous. Keep routine scouting twice a week and stick to the water schedule.`;
  let tamilSummary = `${crop.tamilName} நலமாக உள்ளது. வாரம் இருமுறை பயிரைக் கண்காணித்து பரிந்துரைத்த நீரைப் பாய்ச்சவும்.`;

  if (state === 'Critical') {
    plainSummary = `Urgent action needed: ${primary}. Act today to avoid heavy permanent yield loss.`;
    tamilSummary = `அவசர நடவடிக்கை தேவை: ${tamilPrimary}. மகசூல் இழப்பைத் தடுக்க இன்றே நடவடிக்கை எடுக்கவும்.`;
  } else if (state === 'At Risk') {
    plainSummary = `${primary} is lowering vigor. Fix the top priority below before stress spreads across the plot.`;
    tamilSummary = `${tamilPrimary} காரணமாக பயிர் சோர்வடைகிறது. கீழே உள்ள முக்கிய பணியை முதலில் செய்யவும்.`;
  } else if (state === 'Needs Attention') {
    plainSummary = `Mostly steady, but watch for ${primary.toLowerCase()} over the next 2–3 days.`;
    tamilSummary = `பெரும்பாலும் சீராக உள்ளது; அடுத்த 2–3 நாட்களில் ${tamilPrimary} கவனமாகப் பார்க்கவும்.`;
  }

  const visualFlags = {
    wilted: waterAdequacyPct < 80 || obs.has('cracked-soil') || obs.has('curled-tips') || obs.has('sudden-wilt'),
    waterlogged: waterAdequacyPct > 112 || obs.has('standing-water'),
    yellowed: obs.has('yellow-lower-leaves') || waterAdequacyPct < 70 || obs.has('sticky-residue'),
    spotted: obs.has('leaf-spots') || obs.has('stem-holes') || peakDiseaseRiskScore >= 65
  };

  return {
    overallScore,
    state,
    tamilState,
    waterScore,
    heatScore,
    nutrientScore,
    diseaseScore,
    primaryIssue: primary,
    tamilPrimaryIssue: tamilPrimary,
    plainSummary,
    tamilSummary,
    visualFlags
  };
}
