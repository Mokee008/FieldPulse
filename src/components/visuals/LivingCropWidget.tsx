import React from 'react';
import { tr, type TranslationKey } from '../../i18n/index.ts';
import type { CropId, HealthState, Language } from '../../types/fieldpulse.ts';
import type { PhenologyStatus } from '../../engine/cropHealth.ts';

interface LivingCropWidgetProps {
  language: Language;
  cropId: CropId;
  cropName: string;
  phenology: PhenologyStatus;
  healthState: HealthState;
  overallScore: number;
  visualFlags: {
    wilted: boolean;
    waterlogged: boolean;
    yellowed: boolean;
    spotted: boolean;
  };
  isIrrigating?: boolean;
}

const STATE_BADGE: Record<HealthState, { bg: string; text: string; dot: string; soilKey: TranslationKey }> = {
  Thriving: { bg: 'bg-leaf-100 border-leaf-300', text: 'text-leaf-900', dot: 'bg-leaf-500', soilKey: 'home.soilMoist' },
  'Needs Attention': { bg: 'bg-harvest-100 border-harvest-300', text: 'text-harvest-600', dot: 'bg-harvest-400', soilKey: 'home.soilWatch' },
  'At Risk': { bg: 'bg-terra-100 border-terra-300', text: 'text-terra-700', dot: 'bg-terra-500', soilKey: 'home.soilStress' },
  Critical: { bg: 'bg-rose-100 border-rose-300', text: 'text-rose-900', dot: 'bg-rose-600', soilKey: 'home.soilUrgent' },
};

export const LivingCropWidget: React.FC<LivingCropWidgetProps> = ({
  language,
  cropId,
  cropName,
  phenology,
  healthState,
  overallScore,
  visualFlags,
  isIrrigating = false,
}) => {
  const badge = STATE_BADGE[healthState];
  const stage = phenology.stageIndex; // 0..5
  const isMature = stage >= 3;
  const isHarvest = stage === 5;

  // Botanical palette reacts honestly to physiological stress
  const stem = visualFlags.wilted ? '#867247' : visualFlags.yellowed ? '#68823c' : '#2a6f28';
  const leaf = visualFlags.wilted ? '#a69148' : visualFlags.yellowed ? '#b7b345' : '#489643';
  const leafShade = visualFlags.wilted ? '#6f5c2d' : visualFlags.yellowed ? '#85802a' : '#245822';
  const soilTop = visualFlags.waterlogged ? '#23312f' : visualFlags.wilted ? '#735339' : '#422c1d';
  const soilDeep = visualFlags.waterlogged ? '#131d1c' : visualFlags.wilted ? '#442f1e' : '#23160d';
  const droop = visualFlags.wilted ? 20 : visualFlags.yellowed ? 8 : 0;
  const heightScale = [0.36, 0.52, 0.72, 0.88, 0.96, 1.0][stage];

  const renderSpots = (coords: Array<[number, number]>) =>
    visualFlags.spotted ? (
      <g>
        {coords.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r="3.4" fill="#d9b23a" opacity="0.88" />
            <circle cx={cx} cy={cy} r="1.9" fill="#5c361a" />
          </g>
        ))}
      </g>
    ) : null;

  const renderPlant = () => {
    // Stage 0: seed & sprouting cotyledons for any crop
    if (stage === 0) {
      return (
        <g transform="translate(150, 224)">
          <ellipse cx="0" cy="14" rx="10" ry="6" fill="#6b4426" stroke="#362010" strokeWidth="1.4" />
          <path d="M0 9 Q4 -12 -4 -30" fill="none" stroke={stem} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M-4 -30 Q-18 -38 -15 -47 Q-3 -45 -4 -30 Z" fill={leaf} stroke={leafShade} strokeWidth="1" />
          <path d="M-4 -30 Q10 -36 13 -45 Q2 -46 -4 -30 Z" fill={leaf} stroke={leafShade} strokeWidth="1" />
        </g>
      );
    }

    switch (cropId) {
      case 'paddy':
        return (
          <g transform={`translate(150, 226) scale(${0.95 + stage * 0.02}, ${heightScale})`} className="transition-all duration-700">
            <path d="M0 0 Q-16 -72 -48 -134 M0 0 Q-2 -92 -4 -160 M0 0 Q16 -76 44 -138 M0 0 Q-9 -52 -24 -102 M0 0 Q12 -58 28 -108" fill="none" stroke={stem} strokeWidth="3.8" strokeLinecap="round" />
            <path d="M-48 -134 Q-82 -156 -110 -142 Q-74 -126 -48 -134 Z" fill={leaf} style={{ transform: `rotate(${droop}deg)`, transformOrigin: '-48px -134px' }} />
            <path d="M-4 -160 Q-18 -204 -48 -210 Q-10 -184 -4 -160 Z" fill={leaf} style={{ transform: `rotate(${droop * 0.8}deg)`, transformOrigin: '-4px -160px' }} />
            <path d="M-4 -160 Q28 -204 54 -206 Q16 -184 -4 -160 Z" fill={leaf} style={{ transform: `rotate(${-droop * 0.8}deg)`, transformOrigin: '-4px -160px' }} />
            <path d="M44 -138 Q86 -156 112 -140 Q76 -126 44 -138 Z" fill={leaf} style={{ transform: `rotate(${-droop}deg)`, transformOrigin: '44px -138px' }} />
            {isMature && (
              <g>
                <path d="M-4 -160 Q2 -192 22 -204 Q38 -202 40 -182" fill="none" stroke={isHarvest ? '#d89b21' : '#b7b551'} strokeWidth="2.4" />
                {[[10, -184], [19, -195], [29, -200], [36, -192], [38, -182], [28, -181]].map(([cx, cy], i) => (
                  <ellipse key={i} cx={cx} cy={cy} rx="4.2" ry="2.3" transform={`rotate(30 ${cx} ${cy})`} fill={isHarvest ? '#ecb946' : '#cfd46c'} stroke="#8f6814" strokeWidth="0.7" />
                ))}
                <path d="M-48 -134 Q-64 -158 -84 -150" fill="none" stroke={isHarvest ? '#d89b21' : '#b7b551'} strokeWidth="2" />
                {[[-59, -146], [-72, -153], [-82, -149]].map(([cx, cy], i) => (
                  <ellipse key={i} cx={cx} cy={cy} rx="3.8" ry="2.1" transform={`rotate(-22 ${cx} ${cy})`} fill={isHarvest ? '#ecb946' : '#cfd46c'} stroke="#8f6814" strokeWidth="0.7" />
                ))}
              </g>
            )}
            {renderSpots([[-70, -140], [22, -182], [72, -139], [-20, -172]])}
          </g>
        );

      case 'cotton':
        return (
          <g transform={`translate(150, 226) scale(1, ${heightScale})`} className="transition-all duration-700">
            <path d="M0 0 L0 -132 M0 -48 Q-38 -64 -62 -86 M0 -72 Q36 -90 66 -112 M0 -98 Q-28 -126 -42 -156 M0 -116 Q22 -142 38 -166" fill="none" stroke={stem} strokeWidth="4.6" strokeLinecap="round" />
            {[
              [-62, -86], [66, -112], [-42, -156], [38, -166], [0, -132]
            ].map(([x, y], i) => (
              <path
                key={i}
                d={`M${x} ${y} c-22 -10 -24 -32 -4 -30 c6 -16 24 -12 20 4 c16 4 10 26 -16 26 z`}
                fill={leaf}
                stroke={leafShade}
                strokeWidth="1.2"
                style={{ transform: `rotate(${i % 2 === 0 ? droop * 0.7 : -droop * 0.7}deg)`, transformOrigin: `${x}px ${y}px` }}
              />
            ))}
            {isMature && (
              <g>
                {[[-48, -108], [52, -132], [-26, -172], [28, -178]].map(([cx, cy], i) => (
                  <g key={i} transform={`translate(${cx}, ${cy})`}>
                    <path d="M-8 5 L0 11 L8 5 L0 0 Z" fill="#5b3d24" />
                    <circle cx="-5" cy="-3" r="6" fill="#fbfaf5" stroke="#d7cfbc" strokeWidth="0.8" />
                    <circle cx="5" cy="-3" r="6" fill="#ffffff" stroke="#d7cfbc" strokeWidth="0.8" />
                    <circle cx="0" cy="-9" r="6.5" fill="#fffdf8" stroke="#d7cfbc" strokeWidth="0.8" />
                  </g>
                ))}
              </g>
            )}
            {renderSpots([[-54, -98], [58, -124], [2, -142]])}
          </g>
        );

      case 'sugarcane':
        return (
          <g transform={`translate(150, 226) scale(1, ${heightScale})`} className="transition-all duration-700">
            <rect x="-8" y="-190" width="16" height="190" rx="4" fill={visualFlags.wilted ? '#98814f' : '#4a8540'} stroke={leafShade} strokeWidth="1.4" />
            <rect x="13" y="-154" width="11" height="154" rx="3" fill={stem} opacity="0.9" />
            <rect x="-24" y="-138" width="11" height="138" rx="3" fill={stem} opacity="0.9" />
            {[-32, -68, -104, -140, -176].map((y, i) => (
              <line key={i} x1="-9" y1={y} x2="9" y2={y} stroke="#b7d29d" strokeWidth="2.2" />
            ))}
            <path d="M0 -178 Q-60 -202 -112 -166 Q-60 -180 0 -178 Z" fill={leaf} style={{ transform: `rotate(${droop}deg)`, transformOrigin: '0 -178px' }} />
            <path d="M0 -178 Q60 -202 114 -162 Q60 -180 0 -178 Z" fill={leaf} style={{ transform: `rotate(${-droop}deg)`, transformOrigin: '0 -178px' }} />
            <path d="M0 -190 Q-34 -226 -72 -232 Q-28 -210 0 -190 Z" fill={leaf} />
            <path d="M0 -190 Q36 -226 76 -228 Q30 -208 0 -190 Z" fill={leaf} />
            {renderSpots([[-54, -182], [58, -178], [0, -120]])}
          </g>
        );

      case 'groundnut':
        return (
          <g transform={`translate(150, 226) scale(1.06, ${heightScale})`} className="transition-all duration-700">
            <path d="M0 0 Q-42 -14 -76 -24 M0 0 Q42 -14 78 -24 M0 0 Q-24 -38 -38 -66 M0 0 Q26 -38 40 -66 M0 0 L0 -58" fill="none" stroke={stem} strokeWidth="3.6" strokeLinecap="round" />
            {[[-76, -24], [78, -24], [-38, -66], [40, -66], [0, -60]].map(([x, y], i) => (
              <g key={i} transform={`translate(${x}, ${y}) rotate(${i % 2 === 0 ? droop * 0.6 : -droop * 0.6})`}>
                <ellipse cx="-9" cy="-4" rx="10" ry="6.5" fill={leaf} stroke={leafShade} strokeWidth="0.9" />
                <ellipse cx="9" cy="-4" rx="10" ry="6.5" fill={leaf} stroke={leafShade} strokeWidth="0.9" />
                <ellipse cx="-6" cy="5" rx="9" ry="5.5" fill={leaf} stroke={leafShade} strokeWidth="0.9" />
                <ellipse cx="6" cy="5" rx="9" ry="5.5" fill={leaf} stroke={leafShade} strokeWidth="0.9" />
                {isMature && i % 2 === 0 && <circle cx="0" cy="-2" r="4" fill="#ecb946" />}
              </g>
            ))}
            {stage >= 4 && (
              <g transform="translate(0, 12)">
                <ellipse cx="-26" cy="14" rx="9" ry="4.5" fill="#c9a36f" stroke="#7d562d" strokeWidth="1" />
                <ellipse cx="24" cy="16" rx="9" ry="4.5" fill="#c9a36f" stroke="#7d562d" strokeWidth="1" />
                <ellipse cx="0" cy="21" rx="10" ry="5" fill="#c9a36f" stroke="#7d562d" strokeWidth="1" />
              </g>
            )}
            {renderSpots([[-38, -66], [40, -66], [-72, -26]])}
          </g>
        );

      case 'maize':
        return (
          <g transform={`translate(150, 226) scale(1, ${heightScale})`} className="transition-all duration-700">
            <path d="M0 0 L0 -184" fill="none" stroke={stem} strokeWidth="7" strokeLinecap="round" />
            <path d="M0 -56 Q-62 -82 -102 -58 Q-60 -56 0 -56 Z" fill={leaf} style={{ transform: `rotate(${droop}deg)`, transformOrigin: '0 -56px' }} />
            <path d="M0 -92 Q68 -122 106 -90 Q62 -86 0 -92 Z" fill={leaf} style={{ transform: `rotate(${-droop}deg)`, transformOrigin: '0 -92px' }} />
            <path d="M0 -132 Q-72 -162 -110 -138 Q-64 -128 0 -132 Z" fill={leaf} style={{ transform: `rotate(${droop * 0.9}deg)`, transformOrigin: '0 -132px' }} />
            <path d="M0 -160 Q64 -188 94 -168 Q52 -156 0 -160 Z" fill={leaf} style={{ transform: `rotate(${-droop * 0.9}deg)`, transformOrigin: '0 -160px' }} />
            {isMature && (
              <>
                <path d="M0 -184 L0 -216 M0 -194 Q-16 -206 -22 -218 M0 -194 Q16 -206 22 -218" fill="none" stroke="#d89b21" strokeWidth="2.4" strokeLinecap="round" />
                <g transform="translate(8, -110)">
                  <ellipse cx="12" cy="4" rx="7.5" ry="17" transform="rotate(24 12 4)" fill={isHarvest ? '#ecb946' : '#c6cf59'} stroke="#8e6514" strokeWidth="1" />
                </g>
              </>
            )}
            {renderSpots([[-62, -138], [58, -98], [0, -145]])}
          </g>
        );

      case 'banana':
        return (
          <g transform={`translate(150, 226) scale(1, ${heightScale})`} className="transition-all duration-700">
            <path d="M-12 0 L-8 -126 L8 -126 L12 0 Z" fill={stem} stroke={leafShade} strokeWidth="1.6" />
            <path d="M-5 -124 Q-64 -174 -120 -142 Q-82 -106 -5 -124 Z" fill={leaf} stroke={leafShade} strokeWidth="1.6" style={{ transform: `rotate(${droop * 0.9}deg)`, transformOrigin: '-5px -124px' }} />
            <path d="M5 -124 Q68 -178 124 -146 Q84 -108 5 -124 Z" fill={leaf} stroke={leafShade} strokeWidth="1.6" style={{ transform: `rotate(${-droop * 0.9}deg)`, transformOrigin: '5px -124px' }} />
            <path d="M0 -126 Q14 -202 26 -220 Q-12 -184 0 -126 Z" fill={leaf} stroke={leafShade} strokeWidth="1.6" />
            {isMature && (
              <g transform="translate(18, -96)">
                <path d="M0 0 Q14 18 12 48" fill="none" stroke="#306b2b" strokeWidth="4" />
                <ellipse cx="14" cy="54" rx="7" ry="12" fill="#7c2855" />
                {[0, 1, 2].map(i => (
                  <ellipse key={i} cx={8 + i * 5} cy={20 + i * 7} rx="4.5" ry="7.5" fill={isHarvest ? '#ecb946' : '#7bbd44'} stroke="#456b21" strokeWidth="0.7" />
                ))}
              </g>
            )}
            {renderSpots([[-62, -138], [62, -142], [-34, -148]])}
          </g>
        );

      case 'tomato':
        return (
          <g transform={`translate(150, 226) scale(1, ${heightScale})`} className="transition-all duration-700">
            {/* Wooden stake for realism */}
            <rect x="-12" y="-164" width="5" height="164" rx="2" fill="#8b623f" opacity="0.8" />
            <path d="M0 0 Q-4 -72 0 -142 M0 -46 Q-36 -66 -54 -84 M0 -76 Q38 -94 58 -110 M0 -106 Q-34 -128 -44 -148 M0 -120 Q28 -140 36 -160" fill="none" stroke={stem} strokeWidth="4.2" strokeLinecap="round" />
            {[[-54, -84], [58, -110], [-44, -148], [36, -160], [-14, -110], [18, -74]].map(([x, y], i) => (
              <g key={i} transform={`translate(${x}, ${y}) rotate(${i % 2 === 0 ? droop * 0.7 : -droop * 0.7})`}>
                <ellipse cx="0" cy="0" rx="16" ry="10" fill={leaf} stroke={leafShade} strokeWidth="1" />
                <ellipse cx="-10" cy="-7" rx="10" ry="7" fill={leaf} />
              </g>
            ))}
            {isMature && (
              <g>
                {[[-32, -88], [34, -116], [-18, -138], [20, -68]].map(([cx, cy], i) => (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r="9.5" fill={stage >= 4 ? '#cc462b' : '#76ab48'} stroke="#6e2315" strokeWidth="1" />
                    <circle cx={cx - 3} cy={cy - 3} r="2.2" fill="#ffffff" opacity="0.45" />
                  </g>
                ))}
              </g>
            )}
            {renderSpots([[-54, -84], [54, -110], [-40, -148]])}
          </g>
        );

      default: // ragi
        return (
          <g transform={`translate(150, 226) scale(1, ${heightScale})`} className="transition-all duration-700">
            <path d="M0 0 Q-12 -82 -24 -152 M0 0 L0 -168 M0 0 Q14 -82 28 -150" fill="none" stroke={stem} strokeWidth="3.6" strokeLinecap="round" />
            <path d="M-8 -58 Q-58 -84 -90 -64 Q-54 -56 -8 -58 Z" fill={leaf} style={{ transform: `rotate(${droop}deg)`, transformOrigin: '-8px -58px' }} />
            <path d="M8 -88 Q62 -118 94 -94 Q56 -84 8 -88 Z" fill={leaf} style={{ transform: `rotate(${-droop}deg)`, transformOrigin: '8px -88px' }} />
            {isMature && (
              <g>
                {[[-24, -152], [0, -168], [28, -150]].map(([x, y], i) => (
                  <g key={i} transform={`translate(${x}, ${y})`}>
                    <path d="M0 0 Q-12 -18 -6 -28 M0 0 Q0 -20 4 -30 M0 0 Q12 -16 14 -24" fill="none" stroke={isHarvest ? '#b37b23' : '#9aa84c'} strokeWidth="4.2" strokeLinecap="round" />
                  </g>
                ))}
              </g>
            )}
            {renderSpots([[-54, -68], [52, -98]])}
          </g>
        );
    }
  };

  return (
    <div className="almanac-card rounded-3xl p-4 sm:p-5 overflow-hidden relative select-none">
      {/* Falling droplet animation when irrigation is logged */}
      {isIrrigating && (
        <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
          {[24, 42, 56, 72].map((left, idx) => (
            <div
              key={idx}
              className="absolute top-6 animate-drop-fall"
              style={{ left: `${left}%`, animationDelay: `${idx * 0.18}s` }}
            >
              <svg className="w-5 h-7 text-water-400 fill-current" viewBox="0 0 20 28">
                <path d="M10 0 C6 10 0 16 0 21 A10 10 0 0 0 20 21 C20 16 14 10 10 0 Z" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Top status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 relative z-10">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-loam-500 font-semibold">
            {tr(language, 'home.cropDay', { crop: cropName, day: phenology.daysSinceSowing })}
          </span>
          <h3 className="text-lg font-serif font-bold text-loam-900 leading-tight">
            {language === 'ta' ? phenology.tamilStageLabel : phenology.stageLabel}
          </h3>
        </div>
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold ${badge.bg} ${badge.text}`}>
          <span className={`w-2.5 h-2.5 rounded-full ${badge.dot}`} />
          <span>{tr(language, `health.${healthState}` as TranslationKey)}</span>
          <span className="font-mono opacity-80">{overallScore}/100</span>
        </div>
      </div>

      {/* Main SVG scene */}
      <div className="relative w-full h-[250px] sm:h-[268px] flex items-center justify-center">
        <svg viewBox="0 0 300 264" className="w-full h-full max-w-[360px]">
          <defs>
            <linearGradient id="fp-sky" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={visualFlags.wilted ? '#f4e6c8' : '#ddeef0'} stopOpacity="0.85" />
              <stop offset="100%" stopColor="#fdfbf6" stopOpacity="0.1" />
            </linearGradient>
            <linearGradient id="fp-soil" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={soilTop} />
              <stop offset="100%" stopColor={soilDeep} />
            </linearGradient>
          </defs>

          <rect x="6" y="6" width="288" height="220" rx="18" fill="url(#fp-sky)" />

          {/* Gentle horizon arc */}
          <path d="M6 205 Q100 190 195 202 Q255 208 294 198 L294 226 L6 226 Z" fill="#e5d9bd" opacity="0.5" />

          {/* Living Plant */}
          <g className={visualFlags.wilted ? '' : 'animate-sway-gentle'} style={{ transformOrigin: '150px 226px' }}>
            {renderPlant()}
          </g>

          {/* Soil cross-section */}
          <path d="M6 226 Q150 220 294 226 L294 252 Q294 259 286 259 L14 259 Q6 259 6 252 Z" fill="url(#fp-soil)" />
          <path d="M6 226 Q150 220 294 226" fill="none" stroke={visualFlags.wilted ? '#4c321c' : '#2d1c10'} strokeWidth="2.5" />

          {/* Cracked dry earth fissures */}
          {visualFlags.wilted && (
            <g stroke="#29170b" strokeWidth="1.9" fill="none" strokeLinecap="round">
              <path d="M48 227 L62 242 L76 235 L92 250" />
              <path d="M196 227 L212 240 L226 234 L244 251" />
              <path d="M126 229 L136 242 L150 237" />
            </g>
          )}

          {/* Waterlogged puddles */}
          {visualFlags.waterlogged && (
            <g opacity="0.82">
              <ellipse cx="88" cy="226" rx="40" ry="6" fill="#3ea0b5" stroke="#addce6" strokeWidth="1" />
              <ellipse cx="212" cy="226" rx="44" ry="6.5" fill="#3ea0b5" stroke="#addce6" strokeWidth="1" />
            </g>
          )}
        </svg>

        <span className="absolute bottom-2 left-4 text-[11px] font-medium text-parchment-200">
          {tr(language, badge.soilKey)}
        </span>
        <span className="absolute bottom-2 right-4 text-[11px] font-mono text-parchment-200">
          Kc {phenology.kcCurrent}
        </span>
      </div>

      {/* Phenology Progress Strip (6 Stages) */}
      <div className="mt-3 pt-3 border-t border-parchment-300/80">
        <div className="flex items-center justify-between text-[11px] font-semibold text-loam-600 mb-1.5">
          <span>{tr(language, 'home.seasonProgress', { pct: phenology.progressPct })}</span>
          <span className={phenology.isCriticalWindow ? 'text-terra-600 font-bold' : 'text-leaf-700'}>
            {phenology.isCriticalWindow
              ? tr(language, 'home.criticalWindow')
              : tr(language, 'home.daysToHarvest', { days: phenology.daysToHarvest })}
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {(['seed', 'sprout', 'vegetative', 'flowering', 'filling', 'harvest'] as const).map((sid, idx) => (
            <div key={sid} className="text-center">
              <div
                className={`h-2 rounded-full transition-colors ${
                  idx < stage
                    ? 'bg-leaf-600'
                    : idx === stage
                    ? phenology.isCriticalWindow
                      ? 'bg-terra-500'
                      : 'bg-harvest-400'
                    : 'bg-parchment-300'
                }`}
              />
              <span className={`text-[10px] mt-1 block ${idx === stage ? 'font-bold text-loam-900' : 'text-loam-400'}`}>
                {tr(language, `stageShort.${sid}` as TranslationKey)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
