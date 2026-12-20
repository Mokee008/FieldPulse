import React, { useEffect, useState } from 'react';
import { tr, type TranslationKey } from '../../i18n/index.ts';
import type { CGWBCategory, Language } from '../../types/fieldpulse.ts';

interface WavyWaterVesselProps {
  language: Language;
  adequacyPct: number;
  waterTableMbgl: number;
  cgwbCategory: CGWBCategory;
  sustainableCapMm: number;
  isWaterCapped: boolean;
  onIrrigateClick?: () => void;
  isIrrigating?: boolean;
}

export const WavyWaterVessel: React.FC<WavyWaterVesselProps> = ({
  language,
  adequacyPct,
  waterTableMbgl,
  cgwbCategory,
  sustainableCapMm,
  isWaterCapped,
  onIrrigateClick,
  isIrrigating = false,
}) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    let id: number;
    const t0 = performance.now();
    const tick = (now: number) => {
      setPhase((now - t0) / 1000);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  const fillPct = Math.max(12, Math.min(95, adequacyPct * 0.85));
  const bottomY = 208;
  const topY = 26;
  const waterY = bottomY - (fillPct / 100) * (bottomY - topY);
  const offset = Math.sin(phase * 2.1) * 4.5;
  const offset2 = Math.cos(phase * 1.6) * 3.5;

  const wavePath1 = `M 16 ${waterY + offset} Q 52 ${waterY + offset - 7} 88 ${waterY + offset} T 164 ${waterY + offset} L 180 230 L 16 230 Z`;
  const wavePath2 = `M 16 ${waterY + offset2 + 3} Q 58 ${waterY + offset2 + 9} 100 ${waterY + offset2 + 2} T 180 ${waterY + offset2 + 4} L 180 230 L 16 230 Z`;

  const statusTone =
    cgwbCategory === 'Safe'
      ? 'bg-leaf-100 text-leaf-800 border-leaf-300'
      : cgwbCategory === 'Semi-Critical'
      ? 'bg-harvest-100 text-harvest-600 border-harvest-300'
      : cgwbCategory === 'Critical'
      ? 'bg-terra-100 text-terra-700 border-terra-300'
      : 'bg-rose-100 text-rose-800 border-rose-300';

  return (
    <div className="almanac-card rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-between select-none">
      <div className="w-full flex items-center justify-between gap-2 mb-1">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-water-700 font-semibold">
            {tr(language, 'home.waterAdequacy')}
          </span>
          <div className="text-sm font-bold text-loam-900">
            {tr(language, 'home.pctOfNeed', { pct: adequacyPct })}
          </div>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${statusTone}`}>
          {tr(language, `cgwb.${cgwbCategory}` as TranslationKey)}
        </span>
      </div>

      <div className="relative w-[176px] h-[206px]">
        <svg viewBox="0 0 184 224" className="w-full h-full drop-shadow-sm">
          <defs>
            <clipPath id="fp-drop-clip">
              <path d="M92 20 C68 68 28 116 28 156 A64 64 0 0 0 156 156 C156 116 116 68 92 20 Z" />
            </clipPath>
            <linearGradient id="fp-water-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3ea0b5" />
              <stop offset="55%" stopColor="#1c687a" />
              <stop offset="100%" stopColor="#112e37" />
            </linearGradient>
          </defs>

          <path
            d="M92 20 C68 68 28 116 28 156 A64 64 0 0 0 156 156 C156 116 116 68 92 20 Z"
            fill="#e5f1f3"
            stroke="#82b8c4"
            strokeWidth="3.2"
          />

          <g clipPath="url(#fp-drop-clip)">
            <path d={wavePath2} fill="#76c2d3" opacity="0.5" />
            <path d={wavePath1} fill="url(#fp-water-grad)" />
            <path d={`M16 ${waterY + offset} Q52 ${waterY + offset - 6} 88 ${waterY + offset} T164 ${waterY + offset}`} fill="none" stroke="#d5eef3" strokeWidth="2.5" opacity="0.85" />
          </g>

          {/* Glass shine */}
          <path d="M89 32 C68 74 40 116 40 150 A52 52 0 0 0 56 184" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />

          {/* Depth readout */}
          <g transform="translate(92, 160)">
            <rect x="-38" y="-15" width="76" height="26" rx="13" fill="#112e37" opacity="0.82" />
            <text textAnchor="middle" y="2" fill="#ffffff" fontSize="11.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              {waterTableMbgl} mbgl
            </text>
          </g>
        </svg>
      </div>

      <div className="w-full text-[11px] text-loam-600 flex items-center justify-between pt-2 border-t border-parchment-300/80 mb-3">
        <span>{tr(language, 'home.safeCap')}</span>
        <span className={`font-mono font-semibold ${isWaterCapped ? 'text-terra-600' : 'text-water-700'}`}>
          {sustainableCapMm} {language === 'ta' ? 'மி.மீ/நாள்' : 'mm/day'} {isWaterCapped ? tr(language, 'home.cappedTag') : ''}
        </span>
      </div>

      {onIrrigateClick && (
        <button
          onClick={onIrrigateClick}
          disabled={isIrrigating}
          className="tap-spring touch-target w-full rounded-2xl bg-water-600 hover:bg-water-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-70"
        >
          <svg className={`w-4 h-5 fill-current ${isIrrigating ? 'animate-bounce' : ''}`} viewBox="0 0 20 28">
            <path d="M10 0 C6 10 0 16 0 21 A10 10 0 0 0 20 21 C20 16 14 10 10 0 Z" />
          </svg>
          {isIrrigating ? tr(language, 'home.loggingIrrigation') : tr(language, 'home.logIrrigation')}
        </button>
      )}
    </div>
  );
};
