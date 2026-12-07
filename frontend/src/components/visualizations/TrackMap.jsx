import React, { useMemo } from 'react';

/**
 * Shared Interactive TrackMap Component
 * Renders closed-circuit spline + real-time/replayed car coordinates smoothly.
 */
export default function TrackMap({
  trackPositions = [],
  circuitName = 'Grand Prix Circuit',
  safetyCarStatus = 'NONE',
  selectedDriverNumber = null,
  onSelectDriver,
}) {
  // Build closed parametric SVG track spline matching replay_engine coordinates (1000x600)
  const trackPath = useMemo(() => {
    const pts = [];
    const steps = 120;
    for (let i = 0; i <= steps; i += 1) {
      const angle = (i / steps) * 2 * Math.PI;
      const x = 500 + 340 * Math.cos(angle) + 55 * Math.sin(2 * angle);
      const y = 300 + 190 * Math.sin(angle) + 35 * Math.cos(3 * angle);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return `${pts.join(' ')} Z`;
  }, []);

  const bannerColor =
    safetyCarStatus === 'SAFETY_CAR'
      ? 'bg-amber-500 text-black'
      : safetyCarStatus === 'VIRTUAL_SAFETY_CAR'
      ? 'bg-yellow-400 text-black'
      : 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30';

  return (
    <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-[#2A3245] rounded-2xl p-4 shadow-sm dark:shadow-xl">
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-[10px] font-mono uppercase text-slate-500 dark:text-[#64748B] block">
            Live GPS Telemetry Map
          </span>
          <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white uppercase">
            {circuitName}
          </h3>
        </div>
        <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-black uppercase ${bannerColor}`}>
          {safetyCarStatus === 'NONE' ? 'GREEN TRACK' : safetyCarStatus.replace('_', ' ')}
        </span>
      </div>

      <div className="rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-[#2A3245] p-2">
        <svg viewBox="60 40 880 520" className="w-full h-56 sm:h-64 select-none">
          {/* Outer Kerb / Asphalt */}
          <path
            d={trackPath}
            fill="none"
            stroke="#334155"
            strokeWidth="18"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={trackPath}
            fill="none"
            stroke="#0F172A"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Racing Line */}
          <path
            d={trackPath}
            fill="none"
            stroke={safetyCarStatus === 'NONE' ? '#475569' : '#F59E0B'}
            strokeWidth="2"
            strokeDasharray="6 6"
          />

          {/* Start / Finish Line */}
          <line x1="885" y1="282" x2="905" y2="318" stroke="#E10600" strokeWidth="5" />

          {/* Car Dots */}
          {trackPositions.map((car) => {
            const fill = car.team_colour ? `#${String(car.team_colour).replace('#', '')}` : '#FFFFFF';
            const isSelected = selectedDriverNumber === car.driver_number;
            return (
              <g
                key={car.driver_number}
                onClick={() => onSelectDriver && onSelectDriver(car)}
                className="cursor-pointer transition-all duration-500"
                style={{ transform: `translate(${car.x}px, ${car.y}px)` }}
              >
                {isSelected && (
                  <circle cx="0" cy="0" r="17" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
                )}
                <circle
                  cx="0"
                  cy="0"
                  r={car.position <= 3 ? 11 : 8.5}
                  fill={fill}
                  stroke="#0B0E14"
                  strokeWidth="2"
                />
                <text
                  x="0"
                  y="-14"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="bold"
                  fontFamily="JetBrains Mono, monospace"
                  fill={car.position <= 3 ? '#FFFFFF' : '#94A3B8'}
                >
                  {car.driver_code}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
