// FieldPulse Curated & Synthetic Agronomic Reference Dataset (Tamil Nadu Focus)
// NOTE: Values are realistic hackathon demo approximations grounded in TNAU (agritech.tnau.ac.in),
// FAO-56 (Kc), FAO-33 (Ky), NBSS&LUP soil profiles, and CGWB category norms.
// Replace with live IMD / PWD / TNAU feeds and calibrated regional trials for production deployment.

import type {
  CropProfile,
  DiseaseProfile,
  DistrictProfile,
  SeasonProfile,
  SoilProfile,
  WeatherDay,
  PowerWindowId,
  IrrigationMethod,
} from '../types/fieldpulse.ts';

export const SOIL_PROFILES: SoilProfile[] = [
  {
    id: 'alluvial',
    name: 'Fertile Alluvial Soil',
    tamilName: 'வண்டல் மண்',
    availableWaterCapacityMmPerM: 175,
    infiltrationRateMmHr: 12,
    percolationFactor: 0.22,
    defaultPh: 7.1,
    defaultN: 245,
    defaultP: 18,
    defaultK: 260,
    note: 'Deep Cauvery delta soil with high moisture retention; ideal for paddy and banana.'
  },
  {
    id: 'red-sandy-loam',
    name: 'Red Sandy Loam',
    tamilName: 'செம்மண் (மணல் கலந்த)',
    availableWaterCapacityMmPerM: 115,
    infiltrationRateMmHr: 25,
    percolationFactor: 0.18,
    defaultPh: 6.6,
    defaultN: 185,
    defaultP: 14,
    defaultK: 210,
    note: 'Drains fast; needs smaller, more frequent irrigations and split nitrogen doses.'
  },
  {
    id: 'black-clay',
    name: 'Deep Black Cotton Soil',
    tamilName: 'கரிசல் மண்',
    availableWaterCapacityMmPerM: 205,
    infiltrationRateMmHr: 6,
    percolationFactor: 0.12,
    defaultPh: 7.8,
    defaultN: 210,
    defaultP: 12,
    defaultK: 310,
    note: 'Holds water well but cracks deeply when dry and waterlogs easily in heavy rain.'
  },
  {
    id: 'clay-loam',
    name: 'Clay Loam',
    tamilName: 'களிமண் இருமண்',
    availableWaterCapacityMmPerM: 160,
    infiltrationRateMmHr: 10,
    percolationFactor: 0.15,
    defaultPh: 7.2,
    defaultN: 225,
    defaultP: 16,
    defaultK: 240,
    note: 'Balanced texture; watch drainage during heavy monsoon spells to prevent root rot.'
  },
  {
    id: 'laterite',
    name: 'Laterite Soil',
    tamilName: 'செம்புறை மண்',
    availableWaterCapacityMmPerM: 105,
    infiltrationRateMmHr: 28,
    percolationFactor: 0.2,
    defaultPh: 5.9,
    defaultN: 170,
    defaultP: 10,
    defaultK: 165,
    note: 'Slightly acidic and porous; benefits strongly from compost, lime, and mulch.'
  }
];

export const DISTRICT_PROFILES: DistrictProfile[] = [
  {
    id: 'thanjavur',
    name: 'Thanjavur',
    tamilName: 'தஞ்சாவூர்',
    zone: 'Cauvery Delta',
    lat: 10.787,
    lng: 79.138,
    dominantSoilId: 'alluvial',
    cgwbCategory: 'Semi-Critical',
    extractionStagePercent: 82,
    waterTableMbgl: 8.6,
    sustainableDailyCapMm: 6.4,
    baselineTempC: 31,
    baselineHumidityPct: 79,
    baselineRainfallMmDay: 4.8,
    baselineWindKmh: 9,
    sensorConfidence: 'High',
    recommendedCropIds: ['paddy', 'banana', 'groundnut', 'ragi']
  },
  {
    id: 'tiruvarur',
    name: 'Tiruvarur',
    tamilName: 'திருவாரூர்',
    zone: 'Cauvery Delta',
    lat: 10.766,
    lng: 79.634,
    dominantSoilId: 'alluvial',
    cgwbCategory: 'Safe',
    extractionStagePercent: 64,
    waterTableMbgl: 5.4,
    sustainableDailyCapMm: 7.6,
    baselineTempC: 31,
    baselineHumidityPct: 82,
    baselineRainfallMmDay: 5.4,
    baselineWindKmh: 11,
    sensorConfidence: 'High',
    recommendedCropIds: ['paddy', 'banana', 'sugarcane', 'groundnut']
  },
  {
    id: 'salem',
    name: 'Salem',
    tamilName: 'சேலம்',
    zone: 'North Western',
    lat: 11.664,
    lng: 78.146,
    dominantSoilId: 'red-sandy-loam',
    cgwbCategory: 'Over-Exploited',
    extractionStagePercent: 138,
    waterTableMbgl: 22.8,
    sustainableDailyCapMm: 3.8,
    baselineTempC: 34,
    baselineHumidityPct: 58,
    baselineRainfallMmDay: 1.8,
    baselineWindKmh: 12,
    sensorConfidence: 'High',
    recommendedCropIds: ['groundnut', 'ragi', 'maize', 'cotton']
  },
  {
    id: 'coimbatore',
    name: 'Coimbatore',
    tamilName: 'கோயம்புத்தூர்',
    zone: 'Western',
    lat: 11.017,
    lng: 76.956,
    dominantSoilId: 'black-clay',
    cgwbCategory: 'Over-Exploited',
    extractionStagePercent: 124,
    waterTableMbgl: 28.5,
    sustainableDailyCapMm: 4.0,
    baselineTempC: 32,
    baselineHumidityPct: 64,
    baselineRainfallMmDay: 2.1,
    baselineWindKmh: 14,
    sensorConfidence: 'High',
    recommendedCropIds: ['cotton', 'maize', 'tomato', 'ragi']
  },
  {
    id: 'erode',
    name: 'Erode',
    tamilName: 'ஈரோடு',
    zone: 'Western',
    lat: 11.341,
    lng: 77.717,
    dominantSoilId: 'red-sandy-loam',
    cgwbCategory: 'Critical',
    extractionStagePercent: 95,
    waterTableMbgl: 20.4,
    sustainableDailyCapMm: 5.0,
    baselineTempC: 33,
    baselineHumidityPct: 62,
    baselineRainfallMmDay: 2.2,
    baselineWindKmh: 11,
    sensorConfidence: 'High',
    recommendedCropIds: ['maize', 'sugarcane', 'groundnut', 'tomato']
  },
  {
    id: 'madurai',
    name: 'Madurai',
    tamilName: 'மதுரை',
    zone: 'Southern',
    lat: 9.925,
    lng: 78.12,
    dominantSoilId: 'red-sandy-loam',
    cgwbCategory: 'Semi-Critical',
    extractionStagePercent: 88,
    waterTableMbgl: 12.4,
    sustainableDailyCapMm: 5.6,
    baselineTempC: 34,
    baselineHumidityPct: 60,
    baselineRainfallMmDay: 2.5,
    baselineWindKmh: 10,
    sensorConfidence: 'Medium',
    recommendedCropIds: ['cotton', 'groundnut', 'banana', 'ragi']
  },
  {
    id: 'dharmapuri',
    name: 'Dharmapuri',
    tamilName: 'தர்மபுரி',
    zone: 'North Western',
    lat: 12.121,
    lng: 78.158,
    dominantSoilId: 'red-sandy-loam',
    cgwbCategory: 'Critical',
    extractionStagePercent: 96,
    waterTableMbgl: 18.2,
    sustainableDailyCapMm: 4.8,
    baselineTempC: 33,
    baselineHumidityPct: 57,
    baselineRainfallMmDay: 2.0,
    baselineWindKmh: 10,
    sensorConfidence: 'Medium',
    recommendedCropIds: ['ragi', 'groundnut', 'tomato', 'maize']
  },
  {
    id: 'tiruvallur',
    name: 'Tiruvallur',
    tamilName: 'திருவள்ளூர்',
    zone: 'North Eastern',
    lat: 13.143,
    lng: 79.908,
    dominantSoilId: 'clay-loam',
    cgwbCategory: 'Over-Exploited',
    extractionStagePercent: 112,
    waterTableMbgl: 16.5,
    sustainableDailyCapMm: 4.2,
    baselineTempC: 33,
    baselineHumidityPct: 72,
    baselineRainfallMmDay: 3.1,
    baselineWindKmh: 13,
    sensorConfidence: 'High',
    recommendedCropIds: ['groundnut', 'ragi', 'tomato', 'paddy']
  },
  {
    id: 'tirunelveli',
    name: 'Tirunelveli',
    tamilName: 'திருநெல்வேலி',
    zone: 'Southern',
    lat: 8.714,
    lng: 77.757,
    dominantSoilId: 'black-clay',
    cgwbCategory: 'Semi-Critical',
    extractionStagePercent: 79,
    waterTableMbgl: 11.8,
    sustainableDailyCapMm: 6.1,
    baselineTempC: 32,
    baselineHumidityPct: 68,
    baselineRainfallMmDay: 3.2,
    baselineWindKmh: 14,
    sensorConfidence: 'Medium',
    recommendedCropIds: ['banana', 'paddy', 'cotton', 'maize']
  },
  {
    id: 'kanniyakumari',
    name: 'Kanniyakumari',
    tamilName: 'கன்னியாகுமரி',
    zone: 'High Rainfall',
    lat: 8.088,
    lng: 77.539,
    dominantSoilId: 'laterite',
    cgwbCategory: 'Safe',
    extractionStagePercent: 48,
    waterTableMbgl: 4.2,
    sustainableDailyCapMm: 8.2,
    baselineTempC: 30,
    baselineHumidityPct: 83,
    baselineRainfallMmDay: 6.2,
    baselineWindKmh: 12,
    sensorConfidence: 'High',
    recommendedCropIds: ['banana', 'paddy', 'tomato', 'groundnut']
  },
  {
    id: 'ramanathapuram',
    name: 'Ramanathapuram',
    tamilName: 'ராமநாதபுரம்',
    zone: 'Southern Coastal',
    lat: 9.364,
    lng: 78.84,
    dominantSoilId: 'red-sandy-loam',
    cgwbCategory: 'Over-Exploited',
    extractionStagePercent: 108,
    waterTableMbgl: 14.2,
    sustainableDailyCapMm: 3.9,
    baselineTempC: 34,
    baselineHumidityPct: 74,
    baselineRainfallMmDay: 1.9,
    baselineWindKmh: 17,
    sensorConfidence: 'Low (Sparse)',
    recommendedCropIds: ['ragi', 'groundnut', 'cotton', 'maize']
  }
];

export const SEASON_PROFILES: SeasonProfile[] = [
  {
    id: 'kuruvai',
    name: 'Kuruvai',
    tamilName: 'குறுவை',
    months: 'Jun – Jul',
    atmosphere: 'monsoon',
    isPaddyOnly: true,
    etoMmDay: 4.5,
    tempOffsetC: -1,
    humidityOffsetPct: 8,
    rainFactor: 1.25,
    description: 'Short-duration delta paddy season with humid monsoon winds and watch for leaf blast.'
  },
  {
    id: 'samba',
    name: 'Samba',
    tamilName: 'சம்பா',
    months: 'Aug – Jan',
    atmosphere: 'monsoon',
    isPaddyOnly: true,
    etoMmDay: 4.0,
    tempOffsetC: -3,
    humidityOffsetPct: 12,
    rainFactor: 1.55,
    description: 'Main northeast monsoon paddy crop; heavy rain risk requires smart drainage and blast watch.'
  },
  {
    id: 'navarai',
    name: 'Navarai',
    tamilName: 'நவரை',
    months: 'Dec – Jan',
    atmosphere: 'winter',
    isPaddyOnly: true,
    etoMmDay: 3.8,
    tempOffsetC: -4,
    humidityOffsetPct: -2,
    rainFactor: 0.45,
    description: 'Cool misty winter crop heavily dependent on borewell supply and morning dew management.'
  },
  {
    id: 'sornavari',
    name: 'Sornavari / Kar',
    tamilName: 'சொர்ணவாரி / கார்',
    months: 'Apr – May',
    atmosphere: 'summer',
    isPaddyOnly: true,
    etoMmDay: 6.4,
    tempOffsetC: 4,
    humidityOffsetPct: -12,
    rainFactor: 0.25,
    description: 'Hot peak summer window; high water evaporation and borewell stress—consider millets if tight.'
  },
  {
    id: 'kharif',
    name: 'Kharif (Monsoon)',
    tamilName: 'காரிஃப் (பருவமழை)',
    months: 'Jun – Oct',
    atmosphere: 'monsoon',
    isPaddyOnly: false,
    etoMmDay: 4.4,
    tempOffsetC: -1,
    humidityOffsetPct: 8,
    rainFactor: 1.35,
    description: 'Southwest monsoon sowing window suited for groundnut, maize, cotton, millets, and vegetables.'
  },
  {
    id: 'rabi',
    name: 'Rabi (Winter)',
    tamilName: 'ரபி (குளிர்காலம்)',
    months: 'Oct – Mar',
    atmosphere: 'winter',
    isPaddyOnly: false,
    etoMmDay: 3.7,
    tempOffsetC: -3,
    humidityOffsetPct: 0,
    rainFactor: 0.7,
    description: 'Mild post-monsoon season with cooler nights and lower evaporative demand.'
  },
  {
    id: 'summer',
    name: 'Summer / Zaid',
    tamilName: 'கோடை பருவம்',
    months: 'Mar – May',
    atmosphere: 'summer',
    isPaddyOnly: false,
    etoMmDay: 6.2,
    tempOffsetC: 4,
    humidityOffsetPct: -10,
    rainFactor: 0.3,
    description: 'Dry sunny season—prioritize drip irrigation, mulching, and sucking-pest scouting.'
  }
];

export const CROP_PROFILES: CropProfile[] = [
  {
    id: 'paddy',
    name: 'Paddy (Rice)',
    tamilName: 'நெல்',
    category: 'Cereal',
    isPaddy: true,
    durationDays: 115,
    varietyExample: 'CO 51 / ADT 43',
    defaultSeasonId: 'kuruvai',
    applicableSeasonIds: ['kuruvai', 'samba', 'navarai', 'sornavari'],
    defaultSoilId: 'alluvial',
    kcByPhase: { initial: 1.05, dev: 1.15, mid: 1.25, late: 0.90 },
    kyFactor: 1.15,
    waterNeedClass: 'High',
    droughtResilience: 'Low',
    diseaseResilience: 'Moderate',
    baseYieldTonnesPerAcre: 2.6,
    defaultPricePerTonne: 23500,
    harvestMoistureTargetPct: 14,
    storageDaysSafe: 120,
    optimalTempRangeC: [22, 33],
    costsPerAcre: { seeds: 1400, fertilizer: 4800, protection: 1900, labor: 9500, irrigation: 3200, transport: 1100 },
    npkSplits: [
      { stageId: 'seed', stageLabel: 'Basal (Before transplanting)', nKgPerAcre: 12, pKgPerAcre: 20, kKgPerAcre: 10, organicTip: 'Apply 2 t/ac well-rotted FYM + Azospirillum.' },
      { stageId: 'vegetative', stageLabel: 'Active Tillering (Day 20–25)', nKgPerAcre: 18, pKgPerAcre: 0, kKgPerAcre: 0, organicTip: 'Drain slightly before urea top-dress; avoid before rain.' },
      { stageId: 'flowering', stageLabel: 'Panicle Initiation (Day 45–55)', nKgPerAcre: 18, pKgPerAcre: 0, kKgPerAcre: 10, organicTip: 'Potash boosts grain weight and blast resistance.' }
    ],
    standardPracticeWaterMmSeason: 1250,
    standardPracticeUreaKgAcre: 115
  },
  {
    id: 'cotton',
    name: 'Cotton',
    tamilName: 'பருத்தி',
    category: 'Cash Crop',
    isPaddy: false,
    durationDays: 150,
    varietyExample: 'MCU 13 / Suraj',
    defaultSeasonId: 'kharif',
    applicableSeasonIds: ['kharif', 'rabi', 'summer'],
    defaultSoilId: 'black-clay',
    kcByPhase: { initial: 0.45, dev: 0.78, mid: 1.15, late: 0.65 },
    kyFactor: 0.85,
    waterNeedClass: 'Medium',
    droughtResilience: 'Moderate',
    diseaseResilience: 'Low',
    baseYieldTonnesPerAcre: 1.05,
    defaultPricePerTonne: 72000,
    harvestMoistureTargetPct: 8,
    storageDaysSafe: 180,
    optimalTempRangeC: [21, 35],
    costsPerAcre: { seeds: 2200, fertilizer: 4400, protection: 3600, labor: 8200, irrigation: 2200, transport: 900 },
    npkSplits: [
      { stageId: 'seed', stageLabel: 'Basal (At sowing)', nKgPerAcre: 10, pKgPerAcre: 18, kKgPerAcre: 10, organicTip: 'Intercrop cowpea on bunds to attract beneficial predators.' },
      { stageId: 'vegetative', stageLabel: 'Square Formation (Day 35–40)', nKgPerAcre: 16, pKgPerAcre: 0, kKgPerAcre: 8, organicTip: 'Excess nitrogen attracts whitefly & aphids—keep dose tight.' },
      { stageId: 'flowering', stageLabel: 'Boll Development (Day 65–75)', nKgPerAcre: 12, pKgPerAcre: 0, kKgPerAcre: 10, organicTip: 'Foliar 1% KNO3 supports boll retention.' }
    ],
    standardPracticeWaterMmSeason: 760,
    standardPracticeUreaKgAcre: 95
  },
  {
    id: 'sugarcane',
    name: 'Sugarcane',
    tamilName: 'கரும்பு',
    category: 'Cash Crop',
    isPaddy: false,
    durationDays: 330,
    varietyExample: 'CO 86032',
    defaultSeasonId: 'rabi',
    applicableSeasonIds: ['kharif', 'rabi', 'summer'],
    defaultSoilId: 'clay-loam',
    kcByPhase: { initial: 0.45, dev: 0.85, mid: 1.25, late: 0.75 },
    kyFactor: 1.2,
    waterNeedClass: 'High',
    droughtResilience: 'Moderate',
    diseaseResilience: 'Moderate',
    baseYieldTonnesPerAcre: 42,
    defaultPricePerTonne: 3250,
    harvestMoistureTargetPct: 72,
    storageDaysSafe: 3,
    optimalTempRangeC: [22, 36],
    costsPerAcre: { seeds: 7400, fertilizer: 10200, protection: 3200, labor: 15500, irrigation: 7600, transport: 4200 },
    npkSplits: [
      { stageId: 'seed', stageLabel: 'Basal / Planting', nKgPerAcre: 20, pKgPerAcre: 25, kKgPerAcre: 20, organicTip: 'Use trash mulching to cut evaporation by 25%.' },
      { stageId: 'vegetative', stageLabel: 'Day 45–60 Earthing Up', nKgPerAcre: 32, pKgPerAcre: 0, kKgPerAcre: 18, organicTip: 'Apply alongside drip fertigation if available.' },
      { stageId: 'filling', stageLabel: 'Day 90–120 Grand Growth', nKgPerAcre: 30, pKgPerAcre: 0, kKgPerAcre: 22, organicTip: 'Stop nitrogen 4 months before harvest for higher sugar.' }
    ],
    standardPracticeWaterMmSeason: 1850,
    standardPracticeUreaKgAcre: 175
  },
  {
    id: 'groundnut',
    name: 'Groundnut',
    tamilName: 'வேர்க்கடலை',
    category: 'Oilseed',
    isPaddy: false,
    durationDays: 110,
    varietyExample: 'TMV 7 / VRI 8',
    defaultSeasonId: 'kharif',
    applicableSeasonIds: ['kharif', 'rabi', 'summer'],
    defaultSoilId: 'red-sandy-loam',
    kcByPhase: { initial: 0.40, dev: 0.72, mid: 1.05, late: 0.60 },
    kyFactor: 0.70,
    waterNeedClass: 'Low',
    droughtResilience: 'High',
    diseaseResilience: 'Moderate',
    baseYieldTonnesPerAcre: 1.25,
    defaultPricePerTonne: 64000,
    harvestMoistureTargetPct: 9,
    storageDaysSafe: 150,
    optimalTempRangeC: [20, 34],
    costsPerAcre: { seeds: 3200, fertilizer: 3200, protection: 1600, labor: 6100, irrigation: 1800, transport: 750 },
    npkSplits: [
      { stageId: 'seed', stageLabel: 'Basal (At sowing)', nKgPerAcre: 8, pKgPerAcre: 16, kKgPerAcre: 18, organicTip: 'Seed treatment with Rhizobium + Trichoderma cuts collar rot.' },
      { stageId: 'flowering', stageLabel: 'Pegging (Day 40–45)', nKgPerAcre: 4, pKgPerAcre: 0, kKgPerAcre: 0, organicTip: 'Apply 160 kg/ac Gypsum during earthing-up for plump pods.' }
    ],
    standardPracticeWaterMmSeason: 520,
    standardPracticeUreaKgAcre: 42
  },
  {
    id: 'maize',
    name: 'Maize',
    tamilName: 'மக்காச்சோளம்',
    category: 'Cereal',
    isPaddy: false,
    durationDays: 105,
    varietyExample: 'COH(M) 8',
    defaultSeasonId: 'kharif',
    applicableSeasonIds: ['kharif', 'rabi', 'summer'],
    defaultSoilId: 'black-clay',
    kcByPhase: { initial: 0.40, dev: 0.80, mid: 1.20, late: 0.60 },
    kyFactor: 1.25,
    waterNeedClass: 'Medium',
    droughtResilience: 'Moderate',
    diseaseResilience: 'Moderate',
    baseYieldTonnesPerAcre: 2.85,
    defaultPricePerTonne: 21800,
    harvestMoistureTargetPct: 14,
    storageDaysSafe: 120,
    optimalTempRangeC: [21, 33],
    costsPerAcre: { seeds: 1900, fertilizer: 4100, protection: 2100, labor: 5600, irrigation: 2400, transport: 1000 },
    npkSplits: [
      { stageId: 'seed', stageLabel: 'Basal', nKgPerAcre: 14, pKgPerAcre: 22, kKgPerAcre: 14, organicTip: 'Include Zinc sulphate 10 kg/ac if soil is deficient.' },
      { stageId: 'vegetative', stageLabel: 'Knee-High (Day 25)', nKgPerAcre: 22, pKgPerAcre: 0, kKgPerAcre: 0, organicTip: 'Band-place near roots to prevent runoff loss.' },
      { stageId: 'flowering', stageLabel: 'Tasseling (Day 45–50)', nKgPerAcre: 18, pKgPerAcre: 0, kKgPerAcre: 10, organicTip: 'Never let soil dry out during silking—biggest yield impact.' }
    ],
    standardPracticeWaterMmSeason: 640,
    standardPracticeUreaKgAcre: 105
  },
  {
    id: 'banana',
    name: 'Banana',
    tamilName: 'வாழை',
    category: 'Horticulture',
    isPaddy: false,
    durationDays: 300,
    varietyExample: 'Grand Naine / Poovan',
    defaultSeasonId: 'kharif',
    applicableSeasonIds: ['kharif', 'rabi', 'summer'],
    defaultSoilId: 'alluvial',
    kcByPhase: { initial: 0.65, dev: 0.95, mid: 1.15, late: 0.95 },
    kyFactor: 1.2,
    waterNeedClass: 'High',
    droughtResilience: 'Low',
    diseaseResilience: 'Moderate',
    baseYieldTonnesPerAcre: 17.5,
    defaultPricePerTonne: 16500,
    harvestMoistureTargetPct: 75,
    storageDaysSafe: 10,
    optimalTempRangeC: [20, 34],
    costsPerAcre: { seeds: 6800, fertilizer: 11800, protection: 3600, labor: 14200, irrigation: 5800, transport: 3200 },
    npkSplits: [
      { stageId: 'seed', stageLabel: 'Month 2 Establishment', nKgPerAcre: 20, pKgPerAcre: 14, kKgPerAcre: 25, organicTip: 'Mulch base ring with dried leaves to keep roots cool.' },
      { stageId: 'vegetative', stageLabel: 'Month 4–5 Shooting Prep', nKgPerAcre: 28, pKgPerAcre: 8, kKgPerAcre: 35, organicTip: 'Drip fertigation saves up to 35% fertilizer cost.' },
      { stageId: 'filling', stageLabel: 'Month 7 Bunch Filling', nKgPerAcre: 16, pKgPerAcre: 0, kKgPerAcre: 38, organicTip: 'High potash prevents premature finger splitting.' }
    ],
    standardPracticeWaterMmSeason: 1580,
    standardPracticeUreaKgAcre: 150
  },
  {
    id: 'tomato',
    name: 'Tomato',
    tamilName: 'தக்காளி',
    category: 'Vegetable',
    isPaddy: false,
    durationDays: 100,
    varietyExample: 'PKM 1 / Hybrid F1',
    defaultSeasonId: 'rabi',
    applicableSeasonIds: ['kharif', 'rabi', 'summer'],
    defaultSoilId: 'red-sandy-loam',
    kcByPhase: { initial: 0.60, dev: 0.85, mid: 1.15, late: 0.80 },
    kyFactor: 1.05,
    waterNeedClass: 'Medium',
    droughtResilience: 'Low',
    diseaseResilience: 'Low',
    baseYieldTonnesPerAcre: 13.5,
    defaultPricePerTonne: 14500,
    harvestMoistureTargetPct: 92,
    storageDaysSafe: 6,
    optimalTempRangeC: [18, 30],
    costsPerAcre: { seeds: 3800, fertilizer: 6400, protection: 4200, labor: 12800, irrigation: 2900, transport: 2600 },
    npkSplits: [
      { stageId: 'seed', stageLabel: 'Basal / Transplanting', nKgPerAcre: 12, pKgPerAcre: 24, kKgPerAcre: 18, organicTip: 'Stake early to keep leaves dry and cut blight risk.' },
      { stageId: 'flowering', stageLabel: 'First Flowering (Day 30)', nKgPerAcre: 16, pKgPerAcre: 0, kKgPerAcre: 16, organicTip: 'Calcium + Boron spray prevents blossom-end rot.' },
      { stageId: 'filling', stageLabel: 'Fruit Picking (Day 55)', nKgPerAcre: 12, pKgPerAcre: 0, kKgPerAcre: 20, organicTip: 'Avoid overhead watering once fruits ripen.' }
    ],
    standardPracticeWaterMmSeason: 590,
    standardPracticeUreaKgAcre: 92
  },
  {
    id: 'ragi',
    name: 'Finger Millet (Ragi)',
    tamilName: 'கேழ்வரகு',
    category: 'Millet',
    isPaddy: false,
    durationDays: 95,
    varietyExample: 'CO 15 / GPU 28',
    defaultSeasonId: 'kharif',
    applicableSeasonIds: ['kharif', 'rabi', 'summer'],
    defaultSoilId: 'red-sandy-loam',
    kcByPhase: { initial: 0.35, dev: 0.65, mid: 1.00, late: 0.50 },
    kyFactor: 0.65,
    waterNeedClass: 'Low',
    droughtResilience: 'High',
    diseaseResilience: 'High',
    baseYieldTonnesPerAcre: 1.45,
    defaultPricePerTonne: 38500,
    harvestMoistureTargetPct: 12,
    storageDaysSafe: 240,
    optimalTempRangeC: [20, 35],
    costsPerAcre: { seeds: 750, fertilizer: 1950, protection: 850, labor: 4200, irrigation: 950, transport: 600 },
    npkSplits: [
      { stageId: 'seed', stageLabel: 'Basal', nKgPerAcre: 8, pKgPerAcre: 12, kKgPerAcre: 10, organicTip: 'Low input crop—farmyard manure covers much of its need.' },
      { stageId: 'vegetative', stageLabel: 'Day 25–30 Tillering', nKgPerAcre: 10, pKgPerAcre: 0, kKgPerAcre: 0, organicTip: 'Top-dress only when soil has light moisture.' }
    ],
    standardPracticeWaterMmSeason: 360,
    standardPracticeUreaKgAcre: 40
  }
];

export const DISEASE_CATALOG: DiseaseProfile[] = [
  // PADDY
  {
    id: 'rice-blast',
    cropId: 'paddy',
    name: 'Rice Blast',
    tamilName: 'குலை நோய் (பிளாஸ்ட்)',
    kind: 'Fungal',
    affectedParts: ['leaf', 'stem'],
    visualPatterns: ['spots'],
    spreadSpeed: 'field',
    favoredStages: ['vegetative', 'flowering', 'filling'],
    favoredTempC: [20, 30],
    minHumidityPct: 76,
    favoredByWaterlogging: false,
    favoredByDryHeat: false,
    maxPotentialYieldLossPct: 28,
    shortDescription: 'Diamond-shaped grey spots with brown margins on leaves and dark neck lesions during humid nights.',
    symptomsChecklist: ['Spindle/diamond grey spots on leaves', 'Dark ring near panicle neck', 'Spreads quickly after misty nights'],
    whyItStrikes: 'Humid nights + dense canopy + excess urea weaken leaf walls and let spores multiply fast.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Pause urea top-dressing and widen airflow',
        tamilAction: 'யூரியா இடுவதை நிறுத்தி காற்றோட்டத்தை அதிகரிக்கவும்',
        detail: 'Excess nitrogen softens leaves. Keep thin water film (2 cm), clear bund weeds.',
        costPerAcreInr: 150
      },
      {
        level: 'Biological / Organic',
        action: 'Pseudomonas fluorescens foliar spray',
        tamilAction: 'சூடோமோனாஸ் இலைவழித் தெளிப்பு',
        detail: 'Mix 10 g/L water (or neem oil 3% as preventive barrier) in early evening.',
        costPerAcreInr: 320
      },
      {
        level: 'Targeted Chemical',
        action: 'Strobilurin / Triazole class fungicide',
        tamilAction: 'பூஞ்சாணக் கொல்லி கட்டுப்படுத்தப்பட்ட தெளிப்பு',
        detail: 'Only if >5% leaf area shows active diamond lesions.',
        activeIngredient: 'Tricyclazole 75% WP (or Azoxystrobin class)',
        dilutionGuide: '0.6 g per Liter (~120 g in 200 L water/acre)',
        ppeReminder: 'Wear mask, gloves, and full sleeves. Spray downwind.',
        phiDays: 21,
        costPerAcreInr: 580
      }
    ],
    imageSignature: { dominantIssue: 'brown-spots' }
  },
  {
    id: 'sheath-blight',
    cropId: 'paddy',
    name: 'Sheath Blight',
    tamilName: 'இலை உறை கருகல் நோய்',
    kind: 'Fungal',
    affectedParts: ['stem', 'leaf'],
    visualPatterns: ['spots', 'yellowing'],
    spreadSpeed: 'patch',
    favoredStages: ['vegetative', 'flowering'],
    favoredTempC: [26, 35],
    minHumidityPct: 78,
    favoredByWaterlogging: true,
    favoredByDryHeat: false,
    maxPotentialYieldLossPct: 22,
    shortDescription: 'Oval greenish-grey lesions on the lower stem sheath just above the water line.',
    symptomsChecklist: ['Snake-skin patches on lower stem', 'Lower leaves yellowing upward', 'Starts in dense waterlogged pockets'],
    whyItStrikes: 'Standing warm water + humid thick tillers create an incubator right at the waterline.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Drain standing water for 3–4 days',
        tamilAction: 'தேங்கிய நீரை 3–4 நாட்களுக்கு வடிக்கவும்',
        detail: 'Alternate wetting and drying breaks fungus spread across tillers.',
        costPerAcreInr: 0
      },
      {
        level: 'Biological / Organic',
        action: 'Trichoderma viride drench near base',
        tamilAction: 'டிரைகோடெர்மா அடிப்பாகத்தில் இடவும்',
        detail: 'Apply 1 kg/ac mixed with 25 kg farmyard manure near affected patches.',
        costPerAcreInr: 300
      },
      {
        level: 'Targeted Chemical',
        action: 'Validamycin / Azoxystrobin class spray',
        tamilAction: 'இலை உறை பூஞ்சாணக் கொல்லி தெளிப்பு',
        detail: 'Direct nozzle downward toward stem base instead of top leaves.',
        activeIngredient: 'Hexaconazole 5% EC or Validamycin 3% L',
        dilutionGuide: '2 ml per Liter of water (200 L/acre)',
        ppeReminder: 'Use protective eyewear and nitrile gloves.',
        phiDays: 20,
        costPerAcreInr: 520
      }
    ],
    imageSignature: { dominantIssue: 'brown-spots' }
  },
  {
    id: 'bph-paddy',
    cropId: 'paddy',
    name: 'Brown Plant Hopper (BPH)',
    tamilName: 'புகையான் பூச்சி',
    kind: 'Insect Pest',
    affectedParts: ['stem', 'leaf'],
    visualPatterns: ['wilting', 'yellowing'],
    spreadSpeed: 'patch',
    favoredStages: ['flowering', 'filling'],
    favoredTempC: [25, 34],
    minHumidityPct: 75,
    favoredByWaterlogging: true,
    favoredByDryHeat: false,
    maxPotentialYieldLossPct: 35,
    shortDescription: 'Circular drying patches ("hopper burn") as tiny brown hoppers suck sap at the stem base.',
    symptomsChecklist: ['Round yellowing/burnt patches', 'Tiny brown hoppers jump when tapped', 'Sooty black honeydew at base'],
    whyItStrikes: 'Excess standing water + broad-spectrum sprays that killed spiders and mirid bugs.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Part rows ("alleyways") and drain water',
        tamilAction: 'நீரை வடித்து வரிசைகளுக்கு இடையே காற்றோட்டம் அமைக்கவும்',
        detail: 'Leave 30 cm gap every 2–3 meters so sunlight hits the stem base.',
        costPerAcreInr: 200
      },
      {
        level: 'Biological / Organic',
        action: 'Azadirachtin (Neem) 1500 ppm at stem base',
        tamilAction: 'வேப்பெண்ணெய் அடிப்பாகத் தெளிப்பு',
        detail: 'Conserves natural spiders; apply 3 ml/L targeting lower canopy.',
        costPerAcreInr: 360
      },
      {
        level: 'Targeted Chemical',
        action: 'Selective hopper-control class',
        tamilAction: 'பரிந்துரைக்கப்பட்ட புகையான் கட்டுப்பாட்டு மருந்து',
        detail: 'Avoid synthetic pyrethroids—they trigger hopper resurgence!',
        activeIngredient: 'Pymetrozine 50% WG or Buprofezin 25% SC',
        dilutionGuide: '0.6 g/L (120 g/acre) directed strictly to base',
        ppeReminder: 'Full PPE + keep away from fish ponds & canals.',
        phiDays: 21,
        costPerAcreInr: 720
      }
    ],
    imageSignature: { dominantIssue: 'yellow-chlorosis' }
  },
  // COTTON
  {
    id: 'pink-bollworm',
    cropId: 'cotton',
    name: 'Pink Bollworm',
    tamilName: 'இளஞ்சிவப்பு காய்ப்புழு',
    kind: 'Insect Pest',
    affectedParts: ['fruit', 'stem'],
    visualPatterns: ['holes'],
    spreadSpeed: 'patch',
    favoredStages: ['flowering', 'filling'],
    favoredTempC: [23, 35],
    minHumidityPct: 50,
    favoredByWaterlogging: false,
    favoredByDryHeat: true,
    maxPotentialYieldLossPct: 30,
    shortDescription: 'Rosette flowers and small entry holes inside developing cotton bolls causing stained lint.',
    symptomsChecklist: ['Twisted "rosette" unopened flowers', 'Tiny holes in green bolls', 'Pinkish larva inside seeds'],
    whyItStrikes: 'Late-season carryover moths multiply fastest during warm dry flowering evenings.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Install pheromone traps (5/acre) & remove rosette flowers',
        tamilAction: 'இனக்கவர்ச்சிப் பொறி (5/ஏக்கர்) அமைக்கவும்',
        detail: 'Trigger spray only if trap catches >8 moths/night for 3 consecutive days.',
        costPerAcreInr: 280
      },
      {
        level: 'Biological / Organic',
        action: 'Neem seed kernel extract (NSKE 5%)',
        tamilAction: 'வேப்பங்கொட்டை கரைசல் 5% தெளிப்பு',
        detail: 'Deters egg-laying cleanly without killing ladybirds.',
        costPerAcreInr: 340
      },
      {
        level: 'Targeted Chemical',
        action: 'Emamectin / Spinetoram class insecticide',
        tamilAction: 'காய்ப்புழு கட்டுப்பாட்டு இலக்கு மருந்து',
        detail: 'Rotate mode of action; do not repeat the same molecule twice.',
        activeIngredient: 'Emamectin Benzoate 5% SG',
        dilutionGuide: '0.4 g/L water (80 g in 200 L/acre)',
        ppeReminder: 'Wear gloves & face shield; avoid midday bee foraging.',
        phiDays: 14,
        costPerAcreInr: 620
      }
    ],
    imageSignature: { dominantIssue: 'chewed-dark' }
  },
  {
    id: 'cotton-whitefly',
    cropId: 'cotton',
    name: 'Whitefly & Leaf Curl',
    tamilName: 'வெள்ளை ஈ / இலைச்சுருள்',
    kind: 'Insect Pest',
    affectedParts: ['leaf'],
    visualPatterns: ['yellowing', 'powdery'],
    spreadSpeed: 'field',
    favoredStages: ['vegetative', 'flowering'],
    favoredTempC: [27, 39],
    minHumidityPct: 45,
    favoredByWaterlogging: false,
    favoredByDryHeat: true,
    maxPotentialYieldLossPct: 24,
    shortDescription: 'Clouds of tiny white flies under leaves causing sticky honeydew and curled yellow margins.',
    symptomsChecklist: ['Sticky shine on upper leaves', 'Tiny white flies scatter on shake', 'Upward cupping/thickened veins'],
    whyItStrikes: 'Hot dry spells + excess urea make cotton sap sweet and attractive to whiteflies.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Hang 12 yellow sticky traps/acre',
        tamilAction: 'ஏக்கருக்கு 12 மஞ்சள் ஒட்டும் பொறிகள் கட்டவும்',
        detail: 'Keep traps just at canopy height and replace every 2 weeks.',
        costPerAcreInr: 220
      },
      {
        level: 'Biological / Organic',
        action: 'Neem oil 3% + mild soap water',
        tamilAction: 'வேப்பெண்ணெய் 3% கீழ் இலைகளில் தெளிக்கவும்',
        detail: 'Coat the underside of leaves at dusk.',
        costPerAcreInr: 310
      },
      {
        level: 'Targeted Chemical',
        action: 'Insect growth regulator (IGR) class',
        tamilAction: 'பரிந்துரைக்கப்பட்ட வெள்ளை ஈ மருந்து',
        detail: 'Avoid harsh broad-spectrum sprays that worsen outbreaks later.',
        activeIngredient: 'Pyriproxyfen 10% EC or Diafenthiuron 50% WP',
        dilutionGuide: '1.5 ml/L water targeting underside',
        ppeReminder: 'Mask & gloves required; spray only calm mornings.',
        phiDays: 14,
        costPerAcreInr: 680
      }
    ],
    imageSignature: { dominantIssue: 'white-powdery' }
  },
  // GROUNDNUT
  {
    id: 'tikka-leaf-spot',
    cropId: 'groundnut',
    name: 'Tikka Leaf Spot',
    tamilName: 'டிக்கா இலைப் புள்ளி நோய்',
    kind: 'Fungal',
    affectedParts: ['leaf'],
    visualPatterns: ['spots', 'yellowing'],
    spreadSpeed: 'field',
    favoredStages: ['flowering', 'filling'],
    favoredTempC: [22, 32],
    minHumidityPct: 70,
    favoredByWaterlogging: false,
    favoredByDryHeat: false,
    maxPotentialYieldLossPct: 25,
    shortDescription: 'Dark circular leaf spots encircled by bright yellow halos leading to early leaf drop.',
    symptomsChecklist: ['Round dark spots with yellow ring', 'Leaves dropping early before pod fill', 'Worse after morning dew/showers'],
    whyItStrikes: 'Warm mornings with heavy dew or drizzle let spores penetrate lower canopy leaves.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Remove heavily infected fallen litter',
        tamilAction: 'பாதிக்கப்பட்ட உதிர்ந்த இலைகளை அகற்றவும்',
        detail: 'Rotate next season with millet or sorghum to break spore carryover.',
        costPerAcreInr: 120
      },
      {
        level: 'Biological / Organic',
        action: 'Pseudomonas / Neem extract spray',
        tamilAction: 'சூடோமோனாஸ் / வேப்பம் கரைசல் தெளிப்பு',
        detail: '5% NSKE or 10 g/L bio-fungicide every 12 days when humid.',
        costPerAcreInr: 280
      },
      {
        level: 'Targeted Chemical',
        action: 'Chlorothalonil / Carbendazim-Mancozeb class',
        tamilAction: 'பூஞ்சாணக் கொல்லி கட்டுப்படுத்தப்பட்ட தெளிப்பு',
        detail: 'Use once during early halo spot emergence to protect pod fill.',
        activeIngredient: 'Mancozeb 75% WP (or Tebuconazole class)',
        dilutionGuide: '2 g/L water (400 g in 200 L/acre)',
        ppeReminder: 'Wear gloves and avoid inhalation.',
        phiDays: 18,
        costPerAcreInr: 450
      }
    ],
    imageSignature: { dominantIssue: 'brown-spots' }
  },
  {
    id: 'collar-rot',
    cropId: 'groundnut',
    name: 'Collar Rot',
    tamilName: 'தண்டு அழுகல் நோய்',
    kind: 'Fungal',
    affectedParts: ['root', 'stem'],
    visualPatterns: ['wilting'],
    spreadSpeed: 'patch',
    favoredStages: ['seed', 'sprout', 'vegetative'],
    favoredTempC: [26, 36],
    minHumidityPct: 68,
    favoredByWaterlogging: true,
    favoredByDryHeat: false,
    maxPotentialYieldLossPct: 20,
    shortDescription: 'Sudden wilting of young seedlings with dark black mold crust at the soil line.',
    symptomsChecklist: ['Young plants collapse overnight', 'Shredded collar at soil level', 'Black dusty spores on rotting stem'],
    whyItStrikes: 'Waterlogged soil around young roots combined with warm daytime crusting.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Stop surface flooding & pull wilted plants',
        tamilAction: 'நீர் தேங்குவதை நிறுத்தி வாடிய செடிகளை அகற்றவும்',
        detail: 'Keep furrows open; loosen hard surface crust carefully.',
        costPerAcreInr: 100
      },
      {
        level: 'Biological / Organic',
        action: 'Trichoderma viride soil drench',
        tamilAction: 'டிரைகோடெர்மா மண் நனைப்பு',
        detail: 'Drench base with 4 g/L water; very effective when caught early.',
        costPerAcreInr: 260
      },
      {
        level: 'Targeted Chemical',
        action: 'Copper oxychloride / Carbendazim base drench',
        tamilAction: 'அடிப்பாக பூஞ்சாணக் கொல்லி நனைப்பு',
        detail: 'Spot-drench only affected patches to protect healthy soil microbes.',
        activeIngredient: 'Carbendazim 50% WP',
        dilutionGuide: '1 g/L water around root collar',
        ppeReminder: 'Wear rubber gloves and wash hands thoroughly.',
        phiDays: 25,
        costPerAcreInr: 390
      }
    ],
    imageSignature: { dominantIssue: 'wilt-pale' }
  },
  // MAIZE
  {
    id: 'fall-armyworm',
    cropId: 'maize',
    name: 'Fall Armyworm (FAW)',
    tamilName: 'படைப்புழு (FAW)',
    kind: 'Insect Pest',
    affectedParts: ['leaf', 'stem'],
    visualPatterns: ['holes', 'webbing'],
    spreadSpeed: 'field',
    favoredStages: ['sprout', 'vegetative', 'flowering'],
    favoredTempC: [23, 35],
    minHumidityPct: 50,
    favoredByWaterlogging: false,
    favoredByDryHeat: true,
    maxPotentialYieldLossPct: 36,
    shortDescription: 'Shot-holes on whorl leaves with sawdust-like droppings packed inside the plant funnel.',
    symptomsChecklist: ['Ragged "window-pane" holes in whorl', 'Wet sawdust frass in center funnel', 'Inverted "Y" mark on caterpillar head'],
    whyItStrikes: 'Moths ride evening breezes and lay egg masses right into tender young whorls.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Crush egg masses + apply sand/lime pinch in whorl',
        tamilAction: 'முட்டைகளை நசுக்கி மணல்-சுண்ணாம்பு குருத்தில் இடவும்',
        detail: 'Scout 20 plants/acre at dusk twice weekly during first 40 days.',
        costPerAcreInr: 180
      },
      {
        level: 'Biological / Organic',
        action: 'Neem oil 1500 ppm or Metarhizium anisopliae',
        tamilAction: 'வேப்பெண்ணெய் / மெட்டாரைசியம் குருத்துத் தெளிப்பு',
        detail: 'Pour directly into the central leaf whorl early morning.',
        costPerAcreInr: 350
      },
      {
        level: 'Targeted Chemical',
        action: 'Chlorantraniliprole / Emamectin class',
        tamilAction: 'படைப்புழு இலக்கு மருந்து குருத்துத் தெளிப்பு',
        detail: 'Use only if >15% whorls show fresh frass damage.',
        activeIngredient: 'Emamectin Benzoate 5% SG or Chlorantraniliprole 18.5% SC',
        dilutionGuide: '0.4 g/L aimed squarely into whorl',
        ppeReminder: 'Mask + gloves; keep sprayer steady downward.',
        phiDays: 14,
        costPerAcreInr: 640
      }
    ],
    imageSignature: { dominantIssue: 'chewed-dark' }
  },
  // SUGARCANE
  {
    id: 'red-rot',
    cropId: 'sugarcane',
    name: 'Red Rot',
    tamilName: 'செவ்வழுகல் நோய்',
    kind: 'Fungal',
    affectedParts: ['stem', 'leaf'],
    visualPatterns: ['wilting', 'yellowing'],
    spreadSpeed: 'patch',
    favoredStages: ['vegetative', 'filling', 'harvest'],
    favoredTempC: [24, 34],
    minHumidityPct: 72,
    favoredByWaterlogging: true,
    favoredByDryHeat: false,
    maxPotentialYieldLossPct: 30,
    shortDescription: 'Top crown leaves turn yellow and dry; split cane shows red flesh with white cross-bands and sour smell.',
    symptomsChecklist: ['3rd & 4th leaf yellowing from tip', 'Red interior with white cross patches', 'Sour alcoholic odor on splitting'],
    whyItStrikes: 'Waterlogged furrows and infected setts spread red rot quickly through root contact.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Immediately uproot & destroy infected clumps',
        tamilAction: 'பாதிக்கப்பட்ட கரும்புக் கட்டைகளை உடனே அப்புறப்படுத்தவும்',
        detail: 'Avoid rationing infected plots; improve surface furrow drainage.',
        costPerAcreInr: 300
      },
      {
        level: 'Biological / Organic',
        action: 'Trichoderma soil application in trenches',
        tamilAction: 'டிரைகோடெர்மா வாய்க்காலில் இடவும்',
        detail: 'Boosts root immunity along adjacent healthy rows.',
        costPerAcreInr: 420
      },
      {
        level: 'Targeted Chemical',
        action: 'Sett-treatment & spot drench (preventive only)',
        tamilAction: 'கரணை நேர்த்தி / வேர்பாக நனைப்பு',
        detail: 'No chemical cures advanced internal rot—prevent via healthy setts.',
        activeIngredient: 'Carbendazim / Thiophanate-methyl class',
        dilutionGuide: 'Spot drench uprooted pit with 1 g/L water',
        ppeReminder: 'Wear gloves and boots during pit cleanup.',
        phiDays: 45,
        costPerAcreInr: 480
      }
    ],
    imageSignature: { dominantIssue: 'wilt-pale' }
  },
  // BANANA
  {
    id: 'sigatoka',
    cropId: 'banana',
    name: 'Sigatoka Leaf Spot',
    tamilName: 'சிகடோகா இலைப் புள்ளி',
    kind: 'Fungal',
    affectedParts: ['leaf'],
    visualPatterns: ['spots', 'yellowing'],
    spreadSpeed: 'field',
    favoredStages: ['vegetative', 'flowering', 'filling'],
    favoredTempC: [22, 31],
    minHumidityPct: 76,
    favoredByWaterlogging: true,
    favoredByDryHeat: false,
    maxPotentialYieldLossPct: 26,
    shortDescription: 'Yellowish streaks turning dark brown/black along leaf veins, shrinking bunch weight.',
    symptomsChecklist: ['Narrow yellow streaks merging brown', 'Premature drying of older leaves', 'Triggered after prolonged rain'],
    whyItStrikes: 'High humidity and wet crowded canopy keep spores cycling continuously.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Prune severely spotted lower leaves & drain',
        tamilAction: 'பாதிக்கப்பட்ட கீழ் இலைகளை வெட்டி அகற்றவும்',
        detail: 'Keep at least 6–8 clean green leaves active for bunch filling.',
        costPerAcreInr: 250
      },
      {
        level: 'Biological / Organic',
        action: 'Pseudomonas + horticultural mineral oil',
        tamilAction: 'சூடோமோனாஸ் இலைத் தெளிப்பு',
        detail: 'Apply fine mist over young unfurled leaves early morning.',
        costPerAcreInr: 450
      },
      {
        level: 'Targeted Chemical',
        action: 'Propiconazole / Mancozeb rotation',
        tamilAction: 'சுழற்சி பூஞ்சாணக் கொல்லி தெளிப்பு',
        detail: 'Alternate active ingredients each cycle to avoid resistance.',
        activeIngredient: 'Propiconazole 25% EC (or Carbendazim class)',
        dilutionGuide: '1 ml/L water + sticker agent',
        ppeReminder: 'Protective glasses & mask mandatory for tall canopy spraying.',
        phiDays: 21,
        costPerAcreInr: 720
      }
    ],
    imageSignature: { dominantIssue: 'brown-spots' }
  },
  // TOMATO
  {
    id: 'early-blight',
    cropId: 'tomato',
    name: 'Early / Late Blight',
    tamilName: 'இலைக் கருகல் நோய்',
    kind: 'Fungal',
    affectedParts: ['leaf', 'fruit'],
    visualPatterns: ['spots'],
    spreadSpeed: 'field',
    favoredStages: ['vegetative', 'flowering', 'filling'],
    favoredTempC: [18, 29],
    minHumidityPct: 72,
    favoredByWaterlogging: true,
    favoredByDryHeat: false,
    maxPotentialYieldLossPct: 32,
    shortDescription: 'Target-board concentric brown rings on lower leaves progressing rapidly to stems and fruits.',
    symptomsChecklist: ['Bullseye dark rings on lower leaves', 'Yellow halo & curling leaf edges', 'Dark sunken patch near fruit stem'],
    whyItStrikes: 'Splash irrigation, cool humid evenings, and soil contact spread spores upward.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Stake plants, mulch soil & trim bottom leaves',
        tamilAction: 'செடிகளைக் கட்டி நிறுத்தி கீழ் இலைகளை வெட்டவும்',
        detail: 'Prevents rain splash from soil directly onto foliage.',
        costPerAcreInr: 350
      },
      {
        level: 'Biological / Organic',
        action: 'Trichoderma / Copper soap preventive mist',
        tamilAction: 'டிரைகோடெர்மா பாதுகாப்புத் தெளிப்பு',
        detail: 'Apply every 7–10 days during wet overcast weeks.',
        costPerAcreInr: 380
      },
      {
        level: 'Targeted Chemical',
        action: 'Mancozeb / Cymoxanil class protectant',
        tamilAction: 'பாதுகாப்பு பூஞ்சாணக் கொல்லி தெளிப்பு',
        detail: 'Observe strict waiting interval before picking ripe tomatoes.',
        activeIngredient: 'Azoxystrobin + Difenoconazole (or Mancozeb 75% WP)',
        dilutionGuide: '2 g/L water ensuring uniform leaf coverage',
        ppeReminder: 'Gloves + mask + avoid harvesting before PHI.',
        phiDays: 7,
        costPerAcreInr: 680
      }
    ],
    imageSignature: { dominantIssue: 'brown-spots' }
  },
  // RAGI
  {
    id: 'ragi-blast',
    cropId: 'ragi',
    name: 'Finger Millet Blast',
    tamilName: 'கேழ்வரகு குலை நோய்',
    kind: 'Fungal',
    affectedParts: ['leaf', 'stem'],
    visualPatterns: ['spots'],
    spreadSpeed: 'patch',
    favoredStages: ['flowering', 'filling'],
    favoredTempC: [20, 29],
    minHumidityPct: 76,
    favoredByWaterlogging: false,
    favoredByDryHeat: false,
    maxPotentialYieldLossPct: 18,
    shortDescription: 'Spindle-shaped brown spots on leaves or blackened earhead fingers in prolonged foggy weather.',
    symptomsChecklist: ['Small diamond spots on blades', 'Chaffy grains in wet spells', 'Low risk in dry sunny weather'],
    whyItStrikes: 'Cool misty nights right when earheads emerge trigger mild fungal pressure.',
    treatments: [
      {
        level: 'Cultural / Mechanical',
        action: 'Avoid dense sowing & excess nitrogen',
        tamilAction: 'அடர்த்தியான விதைப்பைத் தவிர்க்கவும்',
        detail: 'Ragi stays naturally resilient when well-spaced and balanced.',
        costPerAcreInr: 0
      },
      {
        level: 'Biological / Organic',
        action: 'Pseudomonas fluorescens preventive spray',
        tamilAction: 'சூடோமோனாஸ் பாதுகாப்புத் தெளிப்பு',
        detail: '5–10 g/L water during earhead emergence if fog persists.',
        costPerAcreInr: 220
      },
      {
        level: 'Targeted Chemical',
        action: 'Tricyclazole class (rarely needed)',
        tamilAction: 'தேவையிருந்தால் மட்டும் பூஞ்சாணக் கொல்லி',
        detail: 'Usually unnecessary unless prolonged cyclone humidity strikes.',
        activeIngredient: 'Carbendazim 50% WP',
        dilutionGuide: '1 g/L water',
        ppeReminder: 'Wear gloves and face mask.',
        phiDays: 20,
        costPerAcreInr: 360
      }
    ],
    imageSignature: { dominantIssue: 'brown-spots' }
  }
];

export const POWER_WINDOWS: Record<PowerWindowId, { label: string; tamil: string; hoursText: string; startHour: number }> = {
  morning: { label: 'Morning Supply', tamil: 'காலை மின்சாரம்', hoursText: '6:00 AM – 10:00 AM', startHour: 6 },
  afternoon: { label: 'Midday Supply', tamil: 'மதிய மின்சாரம்', hoursText: '1:00 PM – 5:00 PM', startHour: 13 },
  night: { label: 'Night Supply', tamil: 'இரவு மின்சாரம்', hoursText: '10:00 PM – 4:00 AM', startHour: 22 },
  anytime: { label: 'Flexible / Solar / Diesel', tamil: 'சூரியசக்தி / டீசல்', hoursText: 'Any daylight window', startHour: 6 }
};

export const IRRIGATION_EFFICIENCY: Record<IrrigationMethod, { label: string; tamil: string; efficiency: number; note: string }> = {
  flood: { label: 'Flood / Basin', tamil: 'வெள்ளப் பாசனம்', efficiency: 0.55, note: 'Highest loss to evaporation & deep percolation' },
  furrow: { label: 'Furrow', tamil: 'சால் பாசனம்', efficiency: 0.68, note: 'Moderate savings over flat flooding' },
  sprinkler: { label: 'Sprinkler', tamil: 'தெளிப்பு பாசனம்', efficiency: 0.78, note: 'Good for groundnut & millets; avoid during high wind' },
  drip: { label: 'Drip', tamil: 'சொட்டு நீர்', efficiency: 0.92, note: 'Saves ~35–42% water & cuts electricity bills sharply' }
};

export const FIELD_OBSERVATION_TILES: Array<{
  id: 'yellow-lower-leaves' | 'curled-tips' | 'standing-water' | 'cracked-soil' | 'sticky-residue' | 'leaf-spots' | 'stem-holes' | 'sudden-wilt';
  label: string;
  tamil: string;
  hint: string;
  category: 'nutrient' | 'water' | 'disease';
}> = [
  { id: 'yellow-lower-leaves', label: 'Yellow Lower Leaves', tamil: 'கீழ் இலை மஞ்சள்', hint: 'Possible low nitrogen or root stress', category: 'nutrient' },
  { id: 'curled-tips', label: 'Curled Leaf Tips', tamil: 'சுருண்ட இலை நுனி', hint: 'Heat or moisture thirst', category: 'water' },
  { id: 'cracked-soil', label: 'Cracked Dry Soil', tamil: 'வறண்ட பிளவு மண்', hint: 'Water deficit at root zone', category: 'water' },
  { id: 'standing-water', label: 'Standing Water', tamil: 'தேங்கிய நீர்', hint: 'Waterlogging & root rot risk', category: 'water' },
  { id: 'leaf-spots', label: 'Spots on Leaves', tamil: 'இலைப் புள்ளிகள்', hint: 'Early fungal/bacterial sign', category: 'disease' },
  { id: 'sticky-residue', label: 'Sticky Leaves', tamil: 'ஒட்டும் இலைகள்', hint: 'Sucking pest / whitefly honeydew', category: 'disease' },
  { id: 'stem-holes', label: 'Holes / Frass', tamil: 'துளை / பூச்சித் துகள்', hint: 'Borer or armyworm activity', category: 'disease' },
  { id: 'sudden-wilt', label: 'Sudden Wilting', tamil: 'திடீர் வாடல்', hint: 'Check stem base & root collar', category: 'disease' }
];

/**
 * Generates a realistic deterministic 10-day synthetic weather forecast
 * from the district baseline and active season profile.
 */
export function buildTenDayForecast(district: DistrictProfile, season: SeasonProfile): WeatherDay[] {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  const seedHash = (district.id.charCodeAt(0) * 13 + season.id.charCodeAt(0) * 7) % 19;

  return Array.from({ length: 10 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const wave = Math.sin((i + seedHash) * 0.85);
    const humidWave = Math.cos((i + seedHash) * 0.7);

    const tempMax = Math.round(district.baselineTempC + season.tempOffsetC + wave * 2.2);
    const tempMin = Math.round(tempMax - (season.atmosphere === 'winter' ? 9 : 8) + humidWave * 1.1);
    const humidity = Math.max(36, Math.min(96, Math.round(district.baselineHumidityPct + season.humidityOffsetPct + humidWave * 10)));

    // Create 1-2 meaningful wet days in monsoon and windy/dry days otherwise for realistic spray guardrails
    const rainSignal = (i === 2 && season.atmosphere === 'monsoon') || (i === 6 && season.rainFactor >= 0.7) || (wave > 0.65 && season.atmosphere !== 'summer');
    const rainMm = rainSignal
      ? Math.round((district.baselineRainfallMmDay * season.rainFactor * (i === 2 ? 2.6 : 1.4)) * 10) / 10
      : Math.round(Math.max(0, (season.rainFactor * district.baselineRainfallMmDay * 0.18 + humidWave * 1.2)) * 10) / 10;

    const rainProb = rainMm >= 8 ? 82 : rainMm >= 2 ? 48 : rainMm > 0 ? 22 : 8;
    const windKmh = Math.max(4, Math.round(district.baselineWindKmh + (i === 4 ? 10 : Math.sin(i + 2) * 4)));
    const etoMm = Math.round((season.etoMmDay * (1 + (tempMax - 30) * 0.03) * (1 - (rainMm > 5 ? 0.18 : 0))) * 10) / 10;
    const leafWetnessHours = Math.max(1, Math.min(16, Math.round((humidity - 48) * 0.24 + (rainMm > 1 ? 4 : 0))));

    return {
      dayIndex: i,
      dateLabel: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      dayName: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : days[d.getDay()],
      tempMaxC: tempMax,
      tempMinC: tempMin,
      humidityPct: humidity,
      rainMm,
      rainProbPct: rainProb,
      windKmh,
      etoMm: Math.max(2.6, etoMm),
      leafWetnessHours
    };
  });
}

export function getDistrict(id: string): DistrictProfile {
  return DISTRICT_PROFILES.find(d => d.id === id) ?? DISTRICT_PROFILES[0];
}
export function getSoil(id: string): SoilProfile {
  return SOIL_PROFILES.find(s => s.id === id) ?? SOIL_PROFILES[0];
}
export function getCrop(id: string): CropProfile {
  return CROP_PROFILES.find(c => c.id === id) ?? CROP_PROFILES[0];
}
export function getSeason(id: string): SeasonProfile {
  return SEASON_PROFILES.find(s => s.id === id) ?? SEASON_PROFILES[0];
}
