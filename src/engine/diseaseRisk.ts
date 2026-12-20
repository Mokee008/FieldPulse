// FieldPulse Engine 2: Disease & Pest Risk Forecast, Symptom Triage & Safe Spray Guardrail
// NOTE: Uses transparent, agronomically grounded rule-based risk heuristics (not black-box ML).
// Always label preview diagnostics honestly and advise confirming with a local agri officer.

import type {
  DiseaseProfile,
  FarmPlot,
  PhenologyStageId,
  RiskLevel,
  WeatherDay,
} from '../types/fieldpulse.ts';

export interface DiseaseRiskForecast {
  disease: DiseaseProfile;
  riskScore: number; // 0..100
  riskLevel: RiskLevel;
  peakDayLabel: string;
  dailyScores: Array<{ dayLabel: string; score: number }>;
  whyPlainLanguage: string;
  whyTamil: string;
  boostedByObservations: boolean;
  boostedByNeighbors: boolean;
}

export interface SprayWindowReport {
  canSprayToday: boolean;
  statusLabel: string;
  reasons: string[];
  tamilReasons: string[];
  nextSafeDayLabel: string;
  nextSafeDayName: string;
  nextSafeDateLabel: string;
  nextSafeTimeSlot: string;
  tamilNextSafeTimeSlot: string;
}

export interface TriageInput {
  cropId: string;
  part: 'leaf' | 'stem' | 'root' | 'fruit';
  pattern: 'spots' | 'powdery' | 'holes' | 'wilting' | 'yellowing' | 'webbing';
  spread: 'single' | 'patch' | 'field';
  recentWaterEvent: 'dry' | 'normal' | 'heavy-rain';
}

export interface TriageDiagnosis {
  disease: DiseaseProfile;
  confidencePct: number;
  confidenceBand: 'Low' | 'Moderate' | 'Good';
  matchReasons: string[];
  tamilMatchReasons: string[];
}

function scoreToLevel(score: number): RiskLevel {
  if (score >= 76) return 'Alert';
  if (score >= 56) return 'High';
  if (score >= 34) return 'Watch';
  return 'Low';
}

/**
 * 7–10 day preventive early-warning disease & pest forecast (before symptoms explode).
 */
export function forecastDiseaseRisks(
  catalog: DiseaseProfile[],
  plot: FarmPlot,
  stageId: PhenologyStageId,
  forecast: WeatherDay[],
  isWaterlogged: boolean,
  neighborThreats: string[] = []
): DiseaseRiskForecast[] {
  const relevant = catalog.filter(d => d.cropId === plot.cropId);
  const obs = new Set(plot.observations);

  return relevant
    .map(disease => {
      const reasons: string[] = [];
      const taReasons: string[] = [];
      const stageMatch = disease.favoredStages.includes(stageId);
      const neighborBoost = neighborThreats.some(t => t.toLowerCase().includes(disease.name.split(' ')[0].toLowerCase()));

      let obsBoost = 0;
      if (disease.kind === 'Fungal' && obs.has('leaf-spots')) obsBoost += 26;
      if (disease.kind === 'Insect Pest' && disease.visualPatterns.includes('holes') && obs.has('stem-holes')) obsBoost += 28;
      if (disease.visualPatterns.includes('yellowing') && (obs.has('sticky-residue') || obs.has('yellow-lower-leaves'))) obsBoost += 16;
      if (disease.visualPatterns.includes('wilting') && obs.has('sudden-wilt')) obsBoost += 28;

      const dailyScores = forecast.slice(0, 7).map(day => {
        let s = 12;
        if (stageMatch) s += 18;

        const avgTemp = (day.tempMaxC + day.tempMinC) / 2;
        const [tMin, tMax] = disease.favoredTempC;
        if (avgTemp >= tMin && avgTemp <= tMax) s += 16;
        else if (avgTemp >= tMin - 3 && avgTemp <= tMax + 3) s += 8;

        if (disease.kind === 'Fungal') {
          if (day.humidityPct >= disease.minHumidityPct) s += 20;
          else if (day.humidityPct >= disease.minHumidityPct - 8) s += 9;
          if (day.leafWetnessHours >= 7 || day.rainMm >= 3) s += 12;
        } else {
          // Insect pests
          if (disease.favoredByDryHeat && day.humidityPct <= 70 && day.tempMaxC >= 30 && day.rainMm < 1) s += 22;
          else if (!disease.favoredByDryHeat && day.humidityPct >= disease.minHumidityPct) s += 18;
        }

        if (disease.favoredByWaterlogging && (isWaterlogged || obs.has('standing-water'))) s += 18;
        if (disease.favoredByDryHeat && obs.has('cracked-soil')) s += 10;
        if (neighborBoost) s += 16;
        s += obsBoost;

        return { dayLabel: day.dayName, score: Math.max(5, Math.min(96, Math.round(s))) };
      });

      const peakEntry = dailyScores.reduce((best, cur) => (cur.score > best.score ? cur : best), dailyScores[0]);
      const avgScore = dailyScores.reduce((sum, d) => sum + d.score, 0) / dailyScores.length;
      const riskScore = Math.max(5, Math.min(96, Math.round(peakEntry.score * 0.65 + avgScore * 0.35)));

      if (stageMatch) {
        reasons.push(`crop is in vulnerable ${stageId} stage`);
        taReasons.push('பயிர் பாதிப்புக்குரிய வளர்ச்சி நிலையில் உள்ளது');
      }
      if (disease.kind === 'Fungal' && forecast.some(d => d.humidityPct >= disease.minHumidityPct)) {
        const peakRh = Math.max(...forecast.slice(0, 7).map(d => d.humidityPct));
        reasons.push(`humid nights (${peakRh}% RH)`);
        taReasons.push(`அதிக ஈரப்பத இரவுகள் (${peakRh}%)`);
      }
      if (disease.favoredByWaterlogging && (isWaterlogged || obs.has('standing-water'))) {
        reasons.push('standing water at base');
        taReasons.push('வேர் பகுதியில் தேங்கிய நீர்');
      }
      if (disease.favoredByDryHeat && forecast.some(d => d.tempMaxC >= 32 && d.rainMm < 1)) {
        reasons.push('warm dry days favoring pest buildup');
        taReasons.push('பூச்சி வளர்ச்சிக்கு உகந்த வெப்ப வறட்சி');
      }
      if (obsBoost > 0) {
        reasons.push('matching symptoms logged in field check');
        taReasons.push('வயல் பரிசோதனையில் அறிகுறி பதிவாகியுள்ளது');
      }
      if (neighborBoost) {
        reasons.push('reported nearby on Outbreak Radar');
        taReasons.push('அருகிலுள்ள வயலில் புகார் பதிவாகியுள்ளது');
      }

      const whyPlainLanguage =
        reasons.length > 0
          ? `Elevated risk driven by ${reasons.slice(0, 3).join(' + ')}.`
          : `Weather stays mostly unfavorable for ${disease.name} this week — continue normal scouting.`;

      const whyTamil =
        taReasons.length > 0
          ? `காரணம்: ${taReasons.slice(0, 3).join(' + ')}.`
          : `இந்த வார வானிலை ${disease.tamilName} பரவலுக்கு சாதகமில்லை — வழக்கமான கண்காணிப்பு போதும்.`;

      return {
        disease,
        riskScore,
        riskLevel: scoreToLevel(riskScore),
        peakDayLabel: peakEntry.dayLabel,
        dailyScores,
        whyPlainLanguage,
        whyTamil,
        boostedByObservations: obsBoost > 0,
        boostedByNeighbors: neighborBoost
      };
    })
    .sort((a, b) => b.riskScore - a.riskScore);
}

/**
 * Guided symptom checker returning top 2-3 differential diagnoses with honest confidence.
 */
export function runSymptomTriage(catalog: DiseaseProfile[], input: TriageInput): TriageDiagnosis[] {
  const candidates = catalog.filter(d => d.cropId === input.cropId);
  const scored = candidates.map(disease => {
    let points = 15;
    const matchReasons: string[] = [];
    const tamilMatchReasons: string[] = [];

    if (disease.affectedParts.includes(input.part)) {
      points += 26;
      matchReasons.push(`Matches affected part (${input.part})`);
      tamilMatchReasons.push('பாதிக்கப்பட்ட பாகம் பொருந்துகிறது');
    }
    if (disease.visualPatterns.includes(input.pattern)) {
      points += 34;
      matchReasons.push(`Matches visible sign (${input.pattern})`);
      tamilMatchReasons.push('கண்கூடான அறிகுறி பொருந்துகிறது');
    }
    if (disease.spreadSpeed === input.spread) {
      points += 12;
      matchReasons.push(`Typical spread speed (${input.spread})`);
      tamilMatchReasons.push('பரவல் வேகம் ஒத்துப்போகிறது');
    }
    if (input.recentWaterEvent === 'heavy-rain' && (disease.favoredByWaterlogging || disease.kind === 'Fungal')) {
      points += 10;
      matchReasons.push('Triggered after wet/rainy spell');
      tamilMatchReasons.push('சமீபத்திய மழை/ஈரப்பதத்திற்குப் பின் தூண்டப்பட்டது');
    } else if (input.recentWaterEvent === 'dry' && disease.favoredByDryHeat) {
      points += 10;
      matchReasons.push('Favored by recent dry warm spell');
      tamilMatchReasons.push('சமீபத்திய வெப்ப வறட்சியால் சாதகம்');
    }

    const confidencePct = Math.max(18, Math.min(89, points)); // Intentionally capped <90% for field honesty
    const confidenceBand: TriageDiagnosis['confidenceBand'] =
      confidencePct >= 68 ? 'Good' : confidencePct >= 46 ? 'Moderate' : 'Low';

    return { disease, confidencePct, confidenceBand, matchReasons, tamilMatchReasons };
  });

  return scored.sort((a, b) => b.confidencePct - a.confidencePct).slice(0, 3);
}

/**
 * Simple client-side image signature heuristic (DEMO PREVIEW — NOT a trained CNN!).
 * Returns a signature bucket to match against the crop's catalog.
 */
export function matchLeafSignature(
  catalog: DiseaseProfile[],
  cropId: string,
  signature: DiseaseProfile['imageSignature']['dominantIssue']
): TriageDiagnosis[] {
  const candidates = catalog.filter(d => d.cropId === cropId);
  return candidates
    .map(disease => {
      const exact = disease.imageSignature.dominantIssue === signature;
      const confidencePct = exact ? 74 : disease.kind === 'Fungal' && signature === 'brown-spots' ? 46 : 29;
      return {
        disease,
        confidencePct,
        confidenceBand: (confidencePct >= 68 ? 'Good' : confidencePct >= 45 ? 'Moderate' : 'Low') as TriageDiagnosis['confidenceBand'],
        matchReasons: exact
          ? ['Leaf color/lesion pattern matches preview signature', 'Confirm underside & stem base in person']
          : ['Partial visual overlap — verify with symptom checklist'],
        tamilMatchReasons: exact
          ? ['இலை நிறம்/புள்ளி வடிவம் முன்னோட்டத்துடன் பொருந்துகிறது', 'இலை அடிப்பகுதியையும் தண்டையும் நேரில் சரிபார்க்கவும்']
          : ['பகுதியளவு பொருத்தம் — அறிகுறி பட்டியலைச் சரிபார்க்கவும்']
      };
    })
    .sort((a, b) => b.confidencePct - a.confidencePct)
    .slice(0, 3);
}

/**
 * Smart "Do NOT Spray Today" Guardrail checking rain wash-off, high wind drift, and midday heat.
 */
export function evaluateSprayWindow(forecast: WeatherDay[]): SprayWindowReport {
  const today = forecast[0];
  const reasons: string[] = [];
  const tamilReasons: string[] = [];

  if (today.rainMm >= 3 || today.rainProbPct >= 45) {
    reasons.push(`Rain likely (${today.rainProbPct}%, ~${today.rainMm} mm) — spray would wash off and waste money.`);
    tamilReasons.push(`மழை வாய்ப்பு அதிகம் (${today.rainProbPct}%, ~${today.rainMm} மி.மீ) — மருந்து கழுவி வீணாகும்.`);
  }
  if (today.windKmh >= 16) {
    reasons.push(`Wind too high (${today.windKmh} km/h) — drift risks neighboring crops & operator exposure.`);
    tamilReasons.push(`காற்று வேகம் அதிகம் (${today.windKmh} கி.மீ/மணி) — மருந்து பக்கத்து பயிர்களுக்குப் பறக்கும்.`);
  }
  if (today.tempMaxC >= 35) {
    reasons.push(`Peak heat (${today.tempMaxC}°C) — causes leaf scorch & hurts midday pollinators.`);
    tamilReasons.push(`கடும் வெப்பம் (${today.tempMaxC}°C) — இலை கருகும், தேனீக்கள் பாதிக்கப்படும்.`);
  }

  const canSprayToday = reasons.length === 0;
  let nextSafeDay = forecast.find((d, i) => i >= (canSprayToday ? 0 : 1) && d.rainProbPct < 45 && d.rainMm < 3 && d.windKmh < 16);
  if (!nextSafeDay) nextSafeDay = forecast[Math.min(forecast.length - 1, 3)];

  return {
    canSprayToday,
    statusLabel: canSprayToday ? 'Safe Spray Window Open' : 'Do NOT Spray Today',
    reasons: canSprayToday
      ? ['Low wind drift, minimal rain risk, safe foliage retention today.']
      : reasons,
    tamilReasons: canSprayToday
      ? ['குறைந்த காற்று, குறைந்த மழை வாய்ப்பு — இன்று தெளிக்க பாதுகாப்பானது.']
      : tamilReasons,
    nextSafeDayLabel: `${nextSafeDay.dayName} (${nextSafeDay.dateLabel})`,
    nextSafeDayName: nextSafeDay.dayName,
    nextSafeDateLabel: nextSafeDay.dateLabel,
    nextSafeTimeSlot: nextSafeDay.tempMaxC >= 33 ? '6:00 AM – 8:00 AM or 5:00 PM – 6:30 PM' : '6:30 AM – 9:00 AM',
    tamilNextSafeTimeSlot: nextSafeDay.tempMaxC >= 33 ? 'காலை 6:00 – 8:00 அல்லது மாலை 5:00 – 6:30' : 'காலை 6:30 – 9:00'
  };
}
