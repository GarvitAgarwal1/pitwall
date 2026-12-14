import React from 'react';

/**
 * Custom Pitwall Vector Emblem — Dual-Blade Apex & Pitlane Telemetry Mark.
 * Designed cleanly for both light and dark canvases down to 16px favicon scale.
 */
export function PitwallMark({ className = 'w-8 h-8', isLight = false }) {
  const frameBg = isLight ? '#0F172A' : '#111622';
  const frameStroke = isLight ? '#1E293B' : 'rgba(255,255,255,0.14)';

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="9"
        fill={frameBg}
        stroke={frameStroke}
        strokeWidth="1.25"
      />
      {/* Top pitlane kerbing accent */}
      <path d="M8 9.5H20.5L18.5 13H8V9.5Z" fill="#FFFFFF" />
      {/* Forward swept crimson apex wing */}
      <path
        d="M8 26.5L14.2 15.5H23.5C26.4 15.5 28 13.8 28 11.4C28 10.6 27.7 9.9 27.3 9.5H23.2L20.8 13.7H11.5L6.5 22.8V26.5H8Z"
        fill="#E10600"
      />
      {/* Lower silver telemetry blade */}
      <path d="M13 26.5L17.4 19H27.8L25.4 23.2H18.4L16.5 26.5H13Z" fill="#E2E8F0" />
      {/* Checkered timing gate micro-ticks */}
      <rect x="24" y="24.5" width="4" height="2" rx="0.5" fill="#E10600" />
    </svg>
  );
}

export default function PitwallLogo({ isLight = false, collapsed = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <PitwallMark
        isLight={isLight}
        className="w-8 h-8 shrink-0 transition-transform duration-300 ease-out group-hover:scale-105"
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
