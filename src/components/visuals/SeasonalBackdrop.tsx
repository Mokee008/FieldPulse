import React from 'react';
import type { SeasonAtmosphere } from '../../types/fieldpulse.ts';

interface SeasonalBackdropProps {
  atmosphere: SeasonAtmosphere;
}

export const SeasonalBackdrop: React.FC<SeasonalBackdropProps> = ({ atmosphere }) => {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden transition-colors duration-700" aria-hidden="true">
      {atmosphere === 'monsoon' && (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-[#d8e8ec]/55 via-[#e5eff0]/25 to-transparent" />
          <div className="absolute -top-24 -left-16 w-[440px] h-[300px] bg-[#9cc0ca]/25 rounded-full blur-3xl animate-mist-drift" />
          <div className="absolute -top-20 -right-12 w-[420px] h-[280px] bg-[#b4cfd4]/30 rounded-full blur-3xl animate-mist-drift" />
          <div className="absolute inset-0 opacity-45">
            {[6, 18, 31, 47, 63, 77, 89, 94].map((left, idx) => (
              <span
                key={idx}
                className="absolute top-0 w-[1.5px] h-14 bg-gradient-to-b from-transparent via-water-400/70 to-transparent animate-rain-streak"
                style={{
                  left: `${left}%`,
                  animationDuration: `${1.3 + (idx % 3) * 0.45}s`,
                  animationDelay: `${idx * 0.28}s`
                }}
              />
            ))}
          </div>
        </>
      )}

      {atmosphere === 'summer' && (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-[#faecc4]/55 via-[#f7e7bf]/20 to-transparent" />
          <div className="absolute -top-24 -right-10 w-[420px] h-[420px] bg-[#f4d685]/35 rounded-full blur-3xl" />
          <svg className="absolute -top-6 right-0 w-72 h-72 opacity-20" viewBox="0 0 220 220">
            <circle cx="178" cy="36" r="28" fill="#d89b21" />
            {[
              [42, 110], [72, 158], [116, 188], [160, 200]
            ].map(([x2, y2], i) => (
              <line key={i} x1="178" y1="36" x2={x2} y2={y2} stroke="#d89b21" strokeWidth="1.5" strokeDasharray="5 6" />
            ))}
          </svg>
        </>
      )}

      {atmosphere === 'winter' && (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-[#e4ecf0]/60 via-[#f2f0e8]/25 to-transparent" />
          <div className="absolute top-1/4 -left-16 w-[130%] h-40 bg-gradient-to-r from-transparent via-white/45 to-transparent blur-2xl animate-mist-drift" />
        </>
      )}
    </div>
  );
};
