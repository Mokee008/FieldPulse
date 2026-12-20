// Automated Verification Suite for FieldPulse Core Engines
// Run with: node --experimental-strip-types src/verify_engines.ts

import {
  buildTenDayForecast,
  CROP_PROFILES,
  DISEASE_CATALOG,
  DISTRICT_PROFILES,
  getCrop,
  getDistrict,
  getSeason,
  getSoil,
} from './data/agronomyData.ts';
import { INITIAL_DEMO_PLOTS } from './data/sampleData.ts';
import { computePhenology, evaluateCropHealth } from './engine/cropHealth.ts';
import {
  evaluateSprayWindow,
  forecastDiseaseRisks,
  matchLeafSignature,
  runSymptomTriage,
} from './engine/diseaseRisk.ts';
import {
  compareCropSuitability,
  computeFarmEconomics,
  computeYieldGap,
  evaluateMarketTiming,
} from './engine/economics.ts';
import {
  computeIrrigationPlan,
  computeNutrientPlan,
  computeResourceSavings,
} from './engine/resources.ts';

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`✓ ${msg}`);
}

console.log('=== FIELDPULSE ENGINE VERIFICATION ===\n');

// 1. Phenology & Crop Health
const paddyPlot = INITIAL_DEMO_PLOTS[0];
const paddy = getCrop(paddyPlot.cropId);
const thanjavur = getDistrict(paddyPlot.districtId);
const kuruvai = getSeason(paddyPlot.seasonId);
const alluvial = getSoil(paddyPlot.soilId);
const forecast = buildTenDayForecast(thanjavur, kuruvai);

assert(forecast.length === 10, `Generated 10-day weather forecast (${forecast[0].tempMaxC}°C / ${forecast[0].humidityPct}% RH)`);
const phenology = computePhenology(paddy, paddyPlot.sowingDate);
assert(phenology.stageIndex >= 0 && phenology.stageIndex <= 5, `Phenology stage valid: ${phenology.stageLabel} (Day ${phenology.daysSinceSowing})`);
assert(phenology.kcCurrent > 0.8 && phenology.kcCurrent <= 1.3, `Paddy Kc reasonable: ${phenology.kcCurrent}`);

// 2. Disease Risk, Triage & Safe Spray Guardrail
const risks = forecastDiseaseRisks(DISEASE_CATALOG, paddyPlot, phenology.stageId, forecast, false, ['Rice Blast']);
assert(risks.length >= 3, `Paddy threats forecasted: ${risks.map(r => `${r.disease.name}(${r.riskScore})`).join(', ')}`);
assert(risks[0].boostedByNeighbors || risks[0].boostedByObservations, 'Top risk reflects field observation / neighbor radar boost');

const triage = runSymptomTriage(DISEASE_CATALOG, {
  cropId: 'paddy',
  part: 'leaf',
  pattern: 'spots',
  spread: 'field',
  recentWaterEvent: 'heavy-rain'
});
assert(triage[0].disease.id === 'rice-blast', `Symptom triage identifies Rice Blast top (${triage[0].confidencePct}%)`);
assert(triage[0].confidencePct < 90, 'Confidence honestly capped below 90%');

const sigMatch = matchLeafSignature(DISEASE_CATALOG, 'maize', 'chewed-dark');
assert(sigMatch[0].disease.id === 'fall-armyworm', `Leaf signature heuristic matches Fall Armyworm (${sigMatch[0].confidencePct}%)`);

const sprayRain = evaluateSprayWindow([{ ...forecast[0], rainMm: 12, rainProbPct: 80, windKmh: 8, tempMaxC: 30 }, ...forecast.slice(1)]);
assert(!sprayRain.canSprayToday && sprayRain.reasons.length > 0, 'Do NOT Spray guardrail blocks spraying before heavy rain');

const sprayWind = evaluateSprayWindow([{ ...forecast[0], rainMm: 0, rainProbPct: 5, windKmh: 22, tempMaxC: 30 }, ...forecast.slice(1)]);
assert(!sprayWind.canSprayToday, 'Do NOT Spray guardrail blocks spraying in high wind');

const sprayClear = evaluateSprayWindow([{ ...forecast[0], rainMm: 0, rainProbPct: 5, windKmh: 8, tempMaxC: 29 }, ...forecast.slice(1)]);
assert(sprayClear.canSprayToday, 'Safe spray window opens in calm dry conditions');

// 3. Resources: FAO-56, Sustainable Cap, Pump Runtime, Drip Savings & Rain Washoff
const floodPlan = computeIrrigationPlan(paddy, thanjavur, alluvial, paddyPlot, phenology.kcCurrent, forecast);
const dripPlan = computeIrrigationPlan(paddy, thanjavur, alluvial, { ...paddyPlot, irrigationMethod: 'drip' }, phenology.kcCurrent, forecast);
assert(floodPlan.recommendedNetMmDay <= thanjavur.sustainableDailyCapMm, `Irrigation net (${floodPlan.recommendedNetMmDay} mm) capped ≤ ${thanjavur.sustainableDailyCapMm} mm`);
assert(dripPlan.totalPlotLitersDay <= floodPlan.totalPlotLitersDay, `Drip (${dripPlan.totalPlotLitersDay} L) uses ≤ flood (${floodPlan.totalPlotLitersDay} L)`);
assert(floodPlan.weeklySchedule.length === 7, 'Generated 7-day power-aware irrigation schedule');

const health = evaluateCropHealth(paddy, paddyPlot, floodPlan.waterAdequacyPct, forecast[0], risks[0].riskScore);
assert(['Thriving', 'Needs Attention', 'At Risk', 'Critical'].includes(health.state), `Crop health state: ${health.state} (${health.overallScore}/100)`);

const nutrientWet = computeNutrientPlan(paddy, paddyPlot, 'vegetative', [
  { ...forecast[0], rainMm: 18, rainProbPct: 85 },
  ...forecast.slice(1)
]);
assert(nutrientWet.rainWashoffWarning, 'Rain wash-off warning fires before heavy rain');

const savings = computeResourceSavings(paddy, { ...paddyPlot, irrigationMethod: 'drip' }, dripPlan, nutrientWet);
assert(savings.waterSavedLitersSeason > 0 && savings.moneySavedInrSeason > 0, `Seasonal savings calculated: ${savings.waterSavedLitersSeason.toLocaleString()} L / ₹${savings.moneySavedInrSeason.toLocaleString()}`);

// 4. Economics: Yield Gap, P&L, Break-Even, Crop Suitability & Market Timing
const yHealthy = computeYieldGap(paddy, paddyPlot, 100, 92, 92, 15);
const yStressed = computeYieldGap(paddy, paddyPlot, 62, 55, 65, 82);
assert(yStressed.forecastTonnesPerAcre < yHealthy.forecastTonnesPerAcre, `Stress reduces yield (${yStressed.forecastTonnesPerAcre} vs ${yHealthy.forecastTonnesPerAcre} t/ac)`);
assert(yStressed.atRiskDiseaseTonnesPerAcre > 0 && yStressed.lostWaterTonnesPerAcre > 0, 'Yield-gap attribution splits water vs disease loss');

const econ = computeFarmEconomics(paddy, paddyPlot, yHealthy);
assert(econ.breakEvenPricePerTonne > 0 && econ.costs.total > 0, `Economics verified: Net ₹${econ.netProfitInr.toLocaleString()}, Break-even ₹${econ.breakEvenPricePerQuintal}/q`);

const salem = getDistrict('salem');
const tightSuitability = compareCropSuitability(CROP_PROFILES, salem, 'tight');
const ragiRow = tightSuitability.find(r => r.crop.id === 'ragi')!;
const paddyRow = tightSuitability.find(r => r.crop.id === 'paddy')!;
assert(ragiRow.fitScore > paddyRow.fitScore, `Tight water Salem ranks Ragi (${ragiRow.fitScore}) above Paddy (${paddyRow.fitScore})`);

const tomatoMarket = evaluateMarketTiming(getCrop('tomato'), 10, 14500);
const ragiMarket = evaluateMarketTiming(getCrop('ragi'), 3, 38500);
assert(tomatoMarket.spoilageRisk === 'High' && ragiMarket.spoilageRisk === 'Low', 'Post-harvest spoilage risk distinguishes tomato vs ragi');

console.log('\n🎉 ALL FIELDPULSE ENGINE CHECKS PASSED!');
