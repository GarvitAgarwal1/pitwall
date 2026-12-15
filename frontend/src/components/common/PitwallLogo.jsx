import React from 'react';

/**
 * Custom Pitwall Vector Emblem — Swept Checkered "P" Monogram.
 * High-contrast vector trace matching the Pitwall racing mark on dark & light canvases.
 */
export function PitwallMark({ className = 'w-11 h-5', isLight = false }) {
  const brandRed = isLight ? '#E10600' : '#FF1801';

  return (
    <svg
      viewBox="0 0 280 116"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Checkered aerodynamic entry blocks */}
      <path d="M15 74H38L29 88H6L15 74Z" fill={brandRed} />
      <path d="M51 56H76L64.5 72.5H39.5L51 56Z" fill={brandRed} />
      <path d="M64.5 74H89.5L75 93H50L64.5 74Z" fill={brandRed} />

      {/* Swept motorsport P circuit ribbon */}
      <path
        d="M91 53L118 22C122 11 129 5 142 5H250C271 5 277 24 273 41C269 59 253 72 230 73H177L151 101C146 107 141 110 133 110H83L124 55C129 45 135 41 146 41H230L220 50H154C147 50 144 54 140 60L118 93C116 98 123 100 128 95L151 64C156 59 165 59 175 59H222C241 59 253 49 253 34C253 23 246 19 235 19H137C132 19 128 21 124 27L102 53H91Z"
        fill={brandRed}
      />
    </svg>
  );
}

export default function PitwallLogo({ isLight = false, collapsed = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <PitwallMark
        isLight={isLight}
        className="w-11 h-5 shrink-0 transition-transform duration-300 ease-out group-hover:scale-105"
      />
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <div className="flex items-baseline gap-0.5 font-black tracking-[0.04em] text-[17px]">
            <span className={isLight ? 'text-slate-950' : 'text-white'}>PIT</span>
            <span className="text-[#E10600]">WALL</span>
          </div>
          <span
            className={`text-[8px] font-mono uppercase tracking-[0.26em] mt-0.5 ${
              isLight ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            TELEMETRY
          </span>
        </div>
      )}
    </div>
  );
}
