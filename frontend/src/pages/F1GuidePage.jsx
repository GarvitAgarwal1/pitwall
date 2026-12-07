import React, { useState } from 'react';
import { Calendar, CircleDot, Flag, ShieldAlert, Wind } from 'lucide-react';
import { SectionHeader } from '../components/ui/Primitives';

export default function F1GuidePage() {
  const [activeGuideTab, setActiveGuideTab] = useState('tyres');

  return (
    <div className="space-y-8">
      <SectionHeader
        badge="2026 / 2027 Regulations"
        subtitle="Active aerodynamics, Straight Mode deployment, Pirelli compounds, FIA race flags, penalties, and Sprint format."
        title="Formula 1 Technical & Sporting Guide"
      />

      {/* Category Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
        {[
          { id: 'tyres', label: 'Tyre Compounds', icon: CircleDot },
          { id: 'drs', label: 'Active Aero & Wing Flap', icon: Wind },
          { id: 'flags', label: 'FIA Race Flags', icon: Flag },
          { id: 'penalties', label: 'Penalties & Infringements', icon: ShieldAlert },
          { id: 'sprint', label: 'Sprint Weekend Format', icon: Calendar },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveGuideTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-2 transition-colors ${
                activeGuideTab === tab.id
                  ? 'bg-[#E10600] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tyre Compounds */}
      {activeGuideTab === 'tyres' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {[
              { code: 'S', name: 'Soft Compound', color: '#EF4444', window: '105°C – 135°C', grip: 'Maximum Grip', life: '15 – 25 Laps', desc: 'Highest chemical grip and cornering speed, but experiences high thermal degradation.' },
              { code: 'M', name: 'Medium Compound', color: '#F59E0B', window: '100°C – 130°C', grip: 'Balanced Grip', life: '22 – 35 Laps', desc: 'Universal race tyre offering consistent stint pace and resilience against blistering.' },
              { code: 'H', name: 'Hard Compound', color: '#94A3B8', window: '110°C – 140°C', grip: 'Durable Grip', life: '30 – 50 Laps', desc: 'Slowest warm-up cycle, virtually immune to thermal degradation. Ideal for 1-stop races.' },
              { code: 'I', name: 'Intermediate', color: '#10B981', window: 'Damp / Light Rain', grip: '30 L/sec dispersion', life: 'Crossover window', desc: 'Grooved tread pattern evacuating 30 litres of water per second at 300 km/h.' },
              { code: 'W', name: 'Full Wet', color: '#3B82F6', window: 'Heavy Standing Water', grip: '85 L/sec dispersion', life: 'Safety car rain', desc: 'Deep tread evacuating 85 litres of water per second to mitigate aquaplaning.' },
            ].map((tyre) => (
              <div
                key={tyre.code}
                className="border-t-2 pt-4 pb-2 border-b border-slate-200 dark:border-white/[0.07] space-y-3"
                style={{ borderTopColor: tyre.color }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-8 h-8 rounded-full border-2 flex items-center justify-center font-mono font-black text-sm"
                    style={{ borderColor: tyre.color, color: tyre.color }}
                  >
                    {tyre.code}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 font-bold">
                    PIRELLI P ZERO
                  </span>
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{tyre.name}</h4>
                <div className="space-y-1 font-mono text-xs text-slate-700 dark:text-slate-300">
                  <div><span className="text-slate-500 dark:text-slate-400">Window:</span> {tyre.window}</div>
                  <div><span className="text-slate-500 dark:text-slate-400">Life:</span> {tyre.life}</div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-200/80 dark:border-white/[0.06]">
                  {tyre.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="border-l-2 border-[#E10600] pl-4 py-1 text-xs font-mono text-slate-700 dark:text-slate-300 space-y-1">
            <span className="font-bold text-slate-900 dark:text-white uppercase text-sm block">
              Mandatory Sporting Compound Regulations
            </span>
            <p>1. In dry races, every classified driver must use at least <strong className="text-slate-900 dark:text-white">two different dry-weather compounds</strong>, requiring at least one pit stop.</p>
            <p>2. If Intermediate or Wet tyres are fitted during a race declared wet, the two-compound rule is waived.</p>
          </div>
        </div>
      )}

      {/* Active Aero / DRS */}
      {activeGuideTab === 'drs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <div className="border-b border-slate-200 dark:border-white/[0.08] pb-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Rear Wing Actuation Mechanism
              </h3>
              <p className="text-xs font-mono text-slate-600 dark:text-slate-400">
                Active aerodynamics & drag reduction flap geometry
              </p>
            </div>

            <div className="bg-slate-100 dark:bg-[#0B0F17] p-6 rounded-xl border border-slate-200 dark:border-white/[0.08] flex flex-col items-center justify-center">
              <svg viewBox="0 0 450 200" className="w-full max-w-md">
                <path d="M 50 150 C 100 150, 350 150, 400 150" stroke="#64748B" strokeWidth="8" strokeLinecap="round" />
                <path d="M 80 150 L 120 70 L 330 70 L 370 150" fill="none" stroke="#475569" strokeWidth="4" />
                <rect x="140" y="70" width="170" height="14" rx="3" fill="#64748B" />
                <g className="animate-pulse">
                  <rect x="140" y="25" width="170" height="14" rx="3" fill="#7C4DFF" />
                  <line x1="225" y1="39" x2="225" y2="70" stroke="#7C4DFF" strokeWidth="3" strokeDasharray="3 3" />
                  <text x="235" y="55" fill="#7C4DFF" fontSize="12" fontFamily="monospace" fontWeight="bold">85mm Slot Gap</text>
                </g>
                <text x="50" y="180" fill="#94A3B8" fontSize="11" fontFamily="monospace">WING ENDPLATE</text>
                <text x="320" y="180" fill="#94A3B8" fontSize="11" fontFamily="monospace">DIFFUSER EXIT</text>
              </svg>
            </div>

            <p className="text-xs font-mono text-slate-600 dark:text-slate-300 leading-relaxed">
              Opening the upper wing element drops aerodynamic drag on straights, yielding 10–14 km/h extra straight-line speed.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-4 font-mono text-xs">
            <div className="border-b border-slate-200 dark:border-white/[0.08] pb-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Activation & Straight Mode Rules
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">FIA Sporting & Technical Directives</p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/[0.08]">
              <div className="py-3 space-y-1">
                <span className="font-bold text-amber-600 dark:text-amber-400 block">1. STRAIGHT MODE & DETECTION WINDOWS</span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  In designated straight-line zones, active front and rear wings transition to low-drag Straight Mode automatically when dry conditions are declared.
                </p>
              </div>
              <div className="py-3 space-y-1">
                <span className="font-bold text-slate-900 dark:text-white block">2. MANUAL OVERRIDE / OVERTAKE BOOST</span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Following within 1.000s at the detection loop unlocks extra electrical MGU-K deployment down to higher speeds for passing.
                </p>
              </div>
              <div className="py-3 space-y-1">
                <span className="font-bold text-[#E10600] block">3. SAFETY CAR & WET WEATHER DEACTIVATION</span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Low-drag wing modes are disabled race-wide during Safety Car, Virtual Safety Car, yellow flags, or wet track declarations.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FIA Race Flags */}
      {activeGuideTab === 'flags' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[
            { flag: 'GREEN', title: 'Green Flag', hex: '#10B981', desc: 'Track is clear. Full racing speed and overtakes permitted.' },
            { flag: 'YELLOW', title: 'Single Yellow Flag', hex: '#F59E0B', desc: 'Hazard beside track. Reduce speed, no overtaking.' },
            { flag: 'DOUBLE YELLOW', title: 'Double Yellow Flag', hex: '#F59E0B', desc: 'Track partially or wholly blocked. Slow significantly, prepare to stop.' },
            { flag: 'SC', title: 'Safety Car (SC)', hex: '#F59E0B', desc: 'Field neutralized behind the Safety Car.' },
            { flag: 'VSC', title: 'Virtual Safety Car (VSC)', hex: '#EAB308', desc: 'All cars must adhere to minimum delta time across all sectors.' },
            { flag: 'RED', title: 'Red Flag', hex: '#EF4444', desc: 'Session suspended immediately. Proceed cautiously to the pit lane.' },
            { flag: 'BLUE', title: 'Blue Flag', hex: '#3B82F6', desc: 'Lapped car must yield to faster car within 3 marshaling sectors.' },
            { flag: 'CHEQUERED', title: 'Chequered Flag', hex: '#94A3B8', desc: 'Session or Grand Prix completed. Proceed to parc fermé.' },
          ].map((f) => (
            <div key={f.title} className="border-t-2 pt-3 pb-2 border-b border-slate-200 dark:border-white/[0.07] space-y-2" style={{ borderTopColor: f.hex }}>
              <div className="flex items-center justify-between">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: f.hex }} />
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">FIA CODE</span>
              </div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white font-mono">{f.title}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      )}

      {/* Penalties */}
      {activeGuideTab === 'penalties' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono text-xs">
          {[
            { type: '5-Second Time Penalty', served: 'Added to pit stop or final race time', trigger: 'Minor track limits (4th warning), causing a minor collision, false start.' },
            { type: '10-Second Time Penalty', served: 'Added to pit stop or final race time', trigger: 'Causing collision forcing driver off track, unsafe pit release.' },
            { type: 'Drive-Through Penalty', served: 'Enter and exit pit lane at pit speed limit without stopping', trigger: 'Speeding in pit lane (>80 km/h), ignoring yellow flags.' },
            { type: '10-Second Stop & Go', served: 'Stop stationary in pit box for 10 seconds without tyre change', trigger: 'Severe sporting infringement, failure to take red flag pit lane entry.' },
            { type: 'Grid Drop Penalty', served: 'Demoted positions on next race starting grid', trigger: 'Impeding in qualifying, exceeding power unit component allocation.' },
            { type: '12 Penalty Points Superlicence Ban', served: 'Automatic 1-race suspension upon reaching 12 points', trigger: 'Accumulated over a rolling 12-month window for driving infractions.' },
          ].map((pen) => (
            <div key={pen.type} className="border-t border-slate-200 dark:border-white/[0.1] pt-4 pb-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#E10600]">{pen.type}</span>
                <ShieldAlert className="w-4 h-4 text-[#E10600]" />
              </div>
              <div className="text-xs text-slate-800 dark:text-slate-200">
                <strong className="text-slate-500 dark:text-slate-400">Execution:</strong> {pen.served}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong className="text-slate-500 dark:text-slate-400">Typical Infringement:</strong> {pen.trigger}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Sprint Format */}
      {activeGuideTab === 'sprint' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 font-mono text-xs">
          <div className="border-t-2 border-slate-400 dark:border-white/30 pt-4 space-y-3">
            <span className="font-bold text-slate-900 dark:text-white text-sm block">
              Standard Grand Prix Weekend
            </span>
            <ul className="space-y-2 text-slate-600 dark:text-slate-300">
              <li><strong className="text-slate-900 dark:text-white">Friday:</strong> Practice 1 (60m) & Practice 2 (60m)</li>
              <li><strong className="text-slate-900 dark:text-white">Saturday:</strong> Practice 3 (60m) & Grand Prix Qualifying (Q1, Q2, Q3)</li>
              <li><strong className="text-slate-900 dark:text-white">Sunday:</strong> Formula 1 Grand Prix (305 km race distance)</li>
              <li className="pt-2 text-[11px] text-slate-500 dark:text-slate-400">
                Parc Fermé takes effect at start of Saturday Qualifying.
              </li>
            </ul>
          </div>

          <div className="border-t-2 border-amber-500 pt-4 space-y-3">
            <span className="font-bold text-amber-600 dark:text-amber-400 text-sm block">
              Sprint Weekend Format (6 Rounds)
            </span>
            <ul className="space-y-2 text-slate-600 dark:text-slate-300">
              <li><strong className="text-slate-900 dark:text-white">Friday:</strong> Practice 1 (60m) & Sprint Qualifying (SQ1, SQ2, SQ3)</li>
              <li><strong className="text-slate-900 dark:text-white">Saturday:</strong> Sprint Race (100 km, 8 to 1 points) & GP Qualifying</li>
              <li><strong className="text-slate-900 dark:text-white">Sunday:</strong> Formula 1 Grand Prix</li>
              <li className="pt-2 text-[11px] text-amber-600 dark:text-amber-300">
                Dual Parc Fermé re-opens after Saturday Sprint to allow setup tweaks before GP Qualifying.
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
