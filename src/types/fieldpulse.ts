export type Language = 'en' | 'ta';
export type UserRole = 'farmer' | 'officer';
export type AppScreen = 'home' | 'disease' | 'resources' | 'economics' | 'officer';

export type CropId =
  | 'paddy'
  | 'cotton'
  | 'sugarcane'
  | 'groundnut'
  | 'maize'
  | 'banana'
  | 'tomato'
  | 'ragi';

export type SeasonAtmosphere = 'monsoon' | 'summer' | 'winter';
export type IrrigationSource = 'borewell' | 'canal' | 'rainfed' | 'drip';
export type IrrigationMethod = 'flood' | 'furrow' | 'sprinkler' | 'drip';
export type PumpSizeHp = 3 | 5 | 7.5;
export type PowerWindowId = 'morning' | 'afternoon' | 'night' | 'anytime';
export type WaterBudget = 'abundant' | 'moderate' | 'tight';

export type PhenologyStageId =
  | 'seed'
  | 'sprout'
  | 'vegetative'
  | 'flowering'
  | 'filling'
  | 'harvest';

export type HealthState = 'Thriving' | 'Needs Attention' | 'At Risk' | 'Critical';
export type RiskLevel = 'Low' | 'Watch' | 'High' | 'Alert';
export type CGWBCategory = 'Safe' | 'Semi-Critical' | 'Critical' | 'Over-Exploited';

export type FieldObservationId =
  | 'yellow-lower-leaves'
  | 'curled-tips'
  | 'standing-water'
  | 'cracked-soil'
  | 'sticky-residue'
  | 'leaf-spots'
  | 'stem-holes'
  | 'sudden-wilt';

export interface SoilProfile {
  id: string;
  name: string;
  tamilName: string;
  availableWaterCapacityMmPerM: number;
  infiltrationRateMmHr: number;
  percolationFactor: number;
  defaultPh: number;
  defaultN: number; // kg/ha rating proxy
  defaultP: number;
  defaultK: number;
  note: string;
}

export interface DistrictProfile {
  id: string;
  name: string;
  tamilName: string;
  zone: string;
  lat: number;
  lng: number;
  dominantSoilId: string;
  cgwbCategory: CGWBCategory;
  extractionStagePercent: number;
  waterTableMbgl: number;
  sustainableDailyCapMm: number; // Sustainable irrigation cap derived from groundwater balance
  baselineTempC: number;
  baselineHumidityPct: number;
  baselineRainfallMmDay: number;
  baselineWindKmh: number;
  sensorConfidence: 'High' | 'Medium' | 'Low (Sparse)';
  recommendedCropIds: CropId[];
}

export interface SeasonProfile {
  id: string;
  name: string;
  tamilName: string;
  months: string;
  atmosphere: SeasonAtmosphere;
  isPaddyOnly: boolean;
  etoMmDay: number;
  tempOffsetC: number;
  humidityOffsetPct: number;
  rainFactor: number;
  description: string;
}

export interface NpkSplitDose {
  stageId: PhenologyStageId;
  stageLabel: string;
  nKgPerAcre: number;
  pKgPerAcre: number;
  kKgPerAcre: number;
  organicTip: string;
}

export interface CropProfile {
  id: CropId;
  name: string;
  tamilName: string;
  category: 'Cereal' | 'Millet' | 'Oilseed' | 'Cash Crop' | 'Horticulture' | 'Vegetable';
  isPaddy: boolean;
  durationDays: number;
  varietyExample: string;
  defaultSeasonId: string;
  applicableSeasonIds: string[];
  defaultSoilId: string;
  // FAO-56 Kc values for Initial / Dev / Mid / Late
  kcByPhase: { initial: number; dev: number; mid: number; late: number };
  // FAO-33 Ky yield response factor to water deficit
  kyFactor: number;
  waterNeedClass: 'Low' | 'Medium' | 'High';
  droughtResilience: 'High' | 'Moderate' | 'Low';
  diseaseResilience: 'High' | 'Moderate' | 'Low';
  baseYieldTonnesPerAcre: number;
  defaultPricePerTonne: number;
  harvestMoistureTargetPct: number;
  storageDaysSafe: number;
  optimalTempRangeC: [number, number];
  costsPerAcre: {
    seeds: number;
    fertilizer: number;
    protection: number;
    labor: number;
    irrigation: number;
    transport: number;
  };
  npkSplits: NpkSplitDose[];
  standardPracticeWaterMmSeason: number;
  standardPracticeUreaKgAcre: number;
}

export interface TreatmentStep {
  level: 'Cultural / Mechanical' | 'Biological / Organic' | 'Targeted Chemical';
  action: string;
  tamilAction: string;
  detail: string;
  activeIngredient?: string;
  dilutionGuide?: string;
  ppeReminder?: string;
  phiDays?: number;
  costPerAcreInr: number;
}

export interface DiseaseProfile {
  id: string;
  cropId: CropId;
  name: string;
  tamilName: string;
  kind: 'Fungal' | 'Bacterial' | 'Viral' | 'Insect Pest';
  affectedParts: Array<'leaf' | 'stem' | 'root' | 'fruit'>;
  visualPatterns: Array<'spots' | 'powdery' | 'holes' | 'wilting' | 'yellowing' | 'webbing'>;
  spreadSpeed: 'single' | 'patch' | 'field';
  favoredStages: PhenologyStageId[];
  favoredTempC: [number, number];
  minHumidityPct: number;
  favoredByWaterlogging: boolean;
  favoredByDryHeat: boolean;
  maxPotentialYieldLossPct: number;
  shortDescription: string;
  symptomsChecklist: string[];
  whyItStrikes: string;
  treatments: TreatmentStep[];
  // For client-side leaf photo preview heuristic (labeled clearly as demo preview)
  imageSignature: {
    dominantIssue: 'brown-spots' | 'yellow-chlorosis' | 'white-powdery' | 'chewed-dark' | 'wilt-pale';
  };
}

export interface WeatherDay {
  dayIndex: number;
  dateLabel: string;
  dayName: string;
  tempMaxC: number;
  tempMinC: number;
  humidityPct: number;
  rainMm: number;
  rainProbPct: number;
  windKmh: number;
  etoMm: number;
  leafWetnessHours: number;
}

export interface SoilHealthCard {
  ph: number;
  nitrogen: 'Low' | 'Medium' | 'High';
  phosphorus: 'Low' | 'Medium' | 'High';
  potassium: 'Low' | 'Medium' | 'High';
}

export interface FarmPlot {
  id: string;
  name: string;
  districtId: string;
  cropId: CropId;
  variety: string;
  seasonId: string;
  soilId: string;
  sowingDate: string; // YYYY-MM-DD
  acreage: number;
  irrigationSource: IrrigationSource;
  irrigationMethod: IrrigationMethod;
  pumpSizeHp: PumpSizeHp;
  powerWindow: PowerWindowId;
  soilHealthCard?: SoilHealthCard;
  observations: FieldObservationId[];
  waterLoggedAt?: string;
  irrigationsLogged: number;
  waterSupplyFactor: number; // interactive stress test / actual supply factor (0.4–1.35)
  expensesOverride?: Partial<CropProfile['costsPerAcre']>;
  marketPriceOverride?: number;
}

export interface OutbreakReport {
  id: string;
  districtId: string;
  cropId: CropId;
  threatName: string;
  locationNote: string;
  distanceKm: number;
  severity: 'Watch' | 'High' | 'Severe';
  reportedAt: string;
  status: 'New' | 'Under Review' | 'Verified';
}

export interface InsuranceEventLog {
  id: string;
  plotId: string;
  date: string;
  type: 'Extreme Rain' | 'Drought Spell' | 'Heatwave' | 'Disease Outbreak' | 'Pest Damage';
  summary: string;
  severity: 'Moderate' | 'Severe';
}
