// Bundled demo plots, outbreak radar seeds, leaf sample cases & insurance event seeds.
// Clearly labeled as synthetic demo data for hackathon presentation.

import type { FarmPlot, OutbreakReport, InsuranceEventLog, CropId } from '../types/fieldpulse.ts';

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
}

export const INITIAL_DEMO_PLOTS: FarmPlot[] = [
  {
    id: 'plot-thanjavur-paddy',
    name: 'North Canal Field',
    districtId: 'thanjavur',
    cropId: 'paddy',
    variety: 'CO 51',
    seasonId: 'kuruvai',
    soilId: 'alluvial',
    sowingDate: daysAgo(52), // Mid-flowering / panicle initiation — high sensitivity!
    acreage: 2.5,
    irrigationSource: 'canal',
    irrigationMethod: 'flood',
    pumpSizeHp: 5,
    powerWindow: 'morning',
    observations: ['leaf-spots'],
    irrigationsLogged: 4,
    waterSupplyFactor: 0.96
  },
  {
    id: 'plot-coimbatore-cotton',
    name: 'Red Well Block',
    districtId: 'coimbatore',
    cropId: 'cotton',
    variety: 'MCU 13',
    seasonId: 'summer',
    soilId: 'black-clay',
    sowingDate: daysAgo(76),
    acreage: 3.0,
    irrigationSource: 'borewell',
    irrigationMethod: 'drip',
    pumpSizeHp: 5,
    powerWindow: 'night',
    observations: ['cracked-soil'],
    irrigationsLogged: 7,
    waterSupplyFactor: 0.72
  },
  {
    id: 'plot-erode-maize',
    name: 'West Bund Maize',
    districtId: 'erode',
    cropId: 'maize',
    variety: 'COH(M) 8',
    seasonId: 'kharif',
    soilId: 'red-sandy-loam',
    sowingDate: daysAgo(34),
    acreage: 1.5,
    irrigationSource: 'borewell',
    irrigationMethod: 'furrow',
    pumpSizeHp: 3,
    powerWindow: 'morning',
    observations: [],
    irrigationsLogged: 3,
    waterSupplyFactor: 0.98
  }
];

export const INITIAL_OUTBREAK_REPORTS: OutbreakReport[] = [
  {
    id: 'rep-1',
    districtId: 'thanjavur',
    cropId: 'paddy',
    threatName: 'Rice Blast',
    locationNote: 'Thiruvaiyaru east bund (near main channel)',
    distanceKm: 4.2,
    severity: 'High',
    reportedAt: '3 hrs ago',
    status: 'Verified'
  },
  {
    id: 'rep-2',
    districtId: 'coimbatore',
    cropId: 'cotton',
    threatName: 'Whitefly & Leaf Curl',
    locationNote: 'Pollachi road hamlet',
    distanceKm: 6.5,
    severity: 'Watch',
    reportedAt: 'Yesterday',
    status: 'Under Review'
  },
  {
    id: 'rep-3',
    districtId: 'erode',
    cropId: 'maize',
    threatName: 'Fall Armyworm (FAW)',
    locationNote: 'Bhavani south village',
    distanceKm: 3.1,
    severity: 'Severe',
    reportedAt: '5 hrs ago',
    status: 'Verified'
  },
  {
    id: 'rep-4',
    districtId: 'salem',
    cropId: 'groundnut',
    threatName: 'Tikka Leaf Spot',
    locationNote: 'Attur ridge plots',
    distanceKm: 8.0,
    severity: 'Watch',
    reportedAt: '2 days ago',
    status: 'New'
  }
];

export const INITIAL_INSURANCE_EVENTS: InsuranceEventLog[] = [
  {
    id: 'ev-1',
    plotId: 'plot-thanjavur-paddy',
    date: daysAgo(4),
    type: 'Extreme Rain',
    summary: '46 mm overnight burst caused temporary waterlogging in low bund corner.',
    severity: 'Moderate'
  },
  {
    id: 'ev-2',
    plotId: 'plot-coimbatore-cotton',
    date: daysAgo(11),
    type: 'Drought Spell',
    summary: '14 dry days with peak 37°C heat and 2-hour power supply cut.',
    severity: 'Severe'
  }
];

export interface LeafSampleCase {
  id: string;
  label: string;
  cropId: CropId;
  visualCue: string;
  simulatedSignature: 'brown-spots' | 'yellow-chlorosis' | 'white-powdery' | 'chewed-dark' | 'wilt-pale';
  swatchColors: [string, string, string];
}

export const DEMO_LEAF_SAMPLES: LeafSampleCase[] = [
  {
    id: 'sample-blast',
    label: 'Paddy Leaf — Grey Diamond Spots',
    cropId: 'paddy',
    visualCue: 'Spindle-shaped grey center with dark brown ring',
    simulatedSignature: 'brown-spots',
    swatchColors: ['#4d823b', '#8d6e4c', '#b7b3a8']
  },
  {
    id: 'sample-bph',
    label: 'Paddy Leaf — Lower Yellowing Burn',
    cropId: 'paddy',
    visualCue: 'Yellow-orange drying creeping upward from base',
    simulatedSignature: 'yellow-chlorosis',
    swatchColors: ['#709b44', '#d6b43d', '#9e6b2b']
  },
  {
    id: 'sample-faw',
    label: 'Maize Whorl — Chewed Holes & Frass',
    cropId: 'maize',
    visualCue: 'Ragged window-pane feeding holes with brown specks',
    simulatedSignature: 'chewed-dark',
    swatchColors: ['#3f7f38', '#5c462e', '#c9bc9a']
  },
  {
    id: 'sample-whitefly',
    label: 'Cotton Leaf — Pale Curled & Sticky',
    cropId: 'cotton',
    visualCue: 'White specks on underside with upward curling',
    simulatedSignature: 'white-powdery',
    swatchColors: ['#5b8a42', '#e8eadc', '#bfc79e']
  }
];

/**
 * Illustrative post-harvest market price curve (Weeks 0..4 after harvest)
 * Shows realistic dip at peak harvest followed by gradual stabilization.
 */
export function buildMarketPriceTrend(basePricePerTonne: number): Array<{ week: string; pricePerTonne: number; note: string }> {
  return [
    { week: 'Harvest Now', pricePerTonne: Math.round(basePricePerTonne * 0.94), note: 'Local mandi peak glut' },
    { week: 'Week 1', pricePerTonne: Math.round(basePricePerTonne * 0.98), note: 'Initial arrivals ease' },
    { week: 'Week 2', pricePerTonne: Math.round(basePricePerTonne * 1.04), note: 'Cleaner dry-grade premium' },
    { week: 'Week 3', pricePerTonne: Math.round(basePricePerTonne * 1.09), note: 'Stronger mill demand' },
    { week: 'Week 4', pricePerTonne: Math.round(basePricePerTonne * 1.11), note: 'Higher storage loss risk' }
  ];
}
